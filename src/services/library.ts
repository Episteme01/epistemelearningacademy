// Daily Library service: import a programme (explicit admin action), give learners access, claim and complete daily lessons.
// Nothing here runs automatically. Import is dry-run first; every write is a deterministic id, so repeating is safe.
import { doc, getDoc, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { C } from '@/config/collections';
import { batchDelete, batchSet, listDocs } from './db';
import { notifyUsers } from './notifications';
import { audit } from './audit';
import { lagosDay } from '@/lib/drip';
import type { Course, CourseEnrollment, Lesson, LessonBody, Student, WithId } from '@/types/models';

export interface LibraryIndexEntry { courseId: string; title: string; class: string; subject: string; lessons: number; modules: number; file: string }
export interface LibraryBundle {
  course: Record<string, unknown> & { id: string; title: string; totalLessons: number };
  modules: { id: string; courseId: string; title: string; order: number }[];
  lessons: (Record<string, unknown> & { id: string; courseId: string; seq: number })[];
  bodies: Record<string, { courseId: string; lessonId: string; seq: number; html: string }>;
  guides: Record<string, { courseId: string; lessonId: string; seq: number; html: string }>;
}

const base = () => `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}curriculum-library/`;

export async function loadLibraryIndex(): Promise<LibraryIndexEntry[]> {
  const r = await fetch(`${base()}index.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('The curriculum library files were not found on the site. Deploy the curriculum-library folder first.');
  return ((await r.json()) as { programmes: LibraryIndexEntry[] }).programmes;
}

export async function loadBundle(file: string): Promise<LibraryBundle> {
  const r = await fetch(`${base()}${file}`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`Could not load ${file}.`);
  return (await r.json()) as LibraryBundle;
}

/** What an import would write. Pure: nothing is written. */
export function importPlan(b: LibraryBundle) {
  return { course: 1, modules: b.modules.length, lessons: b.lessons.length, bodies: Object.keys(b.bodies).length, guides: Object.keys(b.guides).length, writes: 1 + b.modules.length + b.lessons.length + Object.keys(b.bodies).length + Object.keys(b.guides).length };
}

/**
 * Imports one programme. Re-running updates the same documents. The course is published as restricted/assigned
 * (only learners you give access to can see it), so importing alone shows nothing to any learner.
 */
export async function importProgramme(b: LibraryBundle, by: { uid: string; name: string }) {
  const c = b.course;
  const existing = await getDoc(doc(db(), C.courses, c.id));
  const course: Partial<Course> & Record<string, unknown> = {
    title: c.title, slug: String(c.slug ?? c.id), description: String(c.description ?? ''), category: String(c.category ?? 'Preschool'), level: String(c.level ?? ''),
    instructorUid: by.uid, instructorName: by.name, status: 'published', visibility: 'restricted', enrollmentMode: 'assigned', drip: true, totalLessons: c.totalLessons, programmeId: String(c.programmeId ?? ''),
  };
  const ops: { col: string; id: string; data: object }[] = [{ col: C.courses, id: c.id, data: course }];
  for (const m of b.modules) ops.push({ col: C.modules, id: m.id, data: m });
  for (const l of b.lessons) ops.push({ col: C.lessons, id: l.id, data: l });
  for (const [id, v] of Object.entries(b.bodies)) ops.push({ col: C.lessonBodies, id, data: v });
  for (const [id, v] of Object.entries(b.guides)) ops.push({ col: C.libraryGuides, id, data: v });
  await batchSet(ops);
  void audit('library.import', `courses/${c.id}`, `${ops.length} documents${existing.exists() ? ' (update)' : ''}`);
  return { writes: ops.length, updated: existing.exists() };
}

export interface AccessOptions { startISO: string; startDay: number; schoolDaysOnly: boolean }

/** Gives one learner access to a programme. Re-granting keeps their start day unless `restart` is true. */
export async function grantAccess(course: WithId<Course>, who: { uid: string; name: string; studentId?: string; parentUids?: string[] }, o: AccessOptions, restart = false) {
  const id = `${course.id}_${who.uid}`;
  const cur = await getDoc(doc(db(), C.courseEnrollments, id));
  if (cur.exists() && !restart) {
    await batchSet([{ col: C.courseEnrollments, id, data: { schoolDaysOnly: o.schoolDaysOnly, drip: true }, merge: true }]);
    return 'kept' as const;
  }
  const e: CourseEnrollment = {
    courseId: course.id, courseTitle: course.title, uid: who.uid, studentId: who.studentId ?? '', studentName: who.name, parentUids: who.parentUids ?? [],
    status: 'active', progressPct: 0, completedLessons: 0, totalLessons: course.totalLessons ?? 150, drip: true, startDay: o.startDay, schoolDaysOnly: o.schoolDaysOnly,
  };
  await batchSet([{ col: C.courseEnrollments, id, data: { ...e, enrolledAt: serverTimestamp() }, merge: false }]);
  return cur.exists() ? ('restarted' as const) : ('added' as const);
}

export async function grantToClass(course: WithId<Course>, classId: string, o: AccessOptions) {
  const students = (await listDocs<Student>(C.students, [where('classId', '==', classId)])).filter((s) => s.status === 'active' && s.studentUid);
  for (const s of students) await grantAccess(course, { uid: s.studentUid, name: `${s.firstName} ${s.lastName}`, studentId: s.id, parentUids: s.parentUids }, o);
  void notifyUsers(students.map((s) => s.studentUid), { title: `New daily lessons: ${course.title}`, link: '/app/lms/my-courses' });
  void audit('library.grant_class', `courses/${course.id}`, `${students.length} learners from ${o.startISO}`);
  return students.length;
}

/** Removes access. Their progress records stay (staff can still see them); only the enrolment goes. */
export async function revokeAccess(courseId: string, uid: string) {
  await batchDelete([{ col: C.courseEnrollments, id: `${courseId}_${uid}` }]);
  void audit('library.revoke', `courses/${courseId}`, uid);
}

/** The learner claims today's lesson. The rules check the server clock, the start day and the previous lesson. */
export async function claimUnlock(e: WithId<CourseEnrollment>, lesson: WithId<Lesson>) {
  const id = `${e.uid}_${lesson.id}`;
  await setDoc(doc(db(), C.lessonUnlocks, id), { uid: e.uid, courseId: e.courseId, lessonId: lesson.id, seq: lesson.seq ?? 0, unlockedAt: serverTimestamp(), parentUids: e.parentUids ?? [] });
}

export async function fetchBody(lessonId: string): Promise<LessonBody | null> {
  const s = await getDoc(doc(db(), C.lessonBodies, lessonId));
  return s.exists() ? (s.data() as LessonBody) : null;
}

/** Finishes today's lesson (server-stamped, cannot be undone by the learner) and updates the enrolment summary. */
export async function completeDaily(e: WithId<CourseEnrollment>, lesson: WithId<Lesson>, doneCount: number, total: number) {
  await setDoc(doc(db(), C.lessonProgress, `${e.uid}_${lesson.id}`), { uid: e.uid, courseId: e.courseId, lessonId: lesson.id, completedAt: serverTimestamp() });
  const pct = total ? Math.min(100, Math.round(((doneCount + 1) / total) * 100)) : 0;
  await updateDoc(doc(db(), C.courseEnrollments, e.id), {
    completedLessons: doneCount + 1, totalLessons: total, progressPct: pct, status: pct >= 100 ? 'completed' : 'active', lastActivityAt: new Date(),
    lastDoneDay: lagosDay(Date.now()), lastSeq: lesson.seq ?? 0, ...(pct >= 100 ? { completedAt: new Date() } : {}),
  });
  return pct;
}
