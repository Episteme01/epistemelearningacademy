// Super admin / admin: import the daily curriculum, choose who may learn it, and watch today's pulse.
import { useMemo, useState } from 'react';
import { where } from 'firebase/firestore';
import { Download, UserPlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardBody, PageHeader } from '@/components/ui/card';
import { Checkbox, Field, Input, Select } from '@/components/ui/form';
import { ConfirmDialog, Dialog, useToast } from '@/components/ui/overlay';
import { Badge, EmptyState, Progress, Spinner, TableWrap, Td, Th, Tabs } from '@/components/ui/data';
import { useAuth } from '@/features/auth/AuthContext';
import { useCollection } from '@/hooks/useFirestore';
import { C } from '@/config/collections';
import { errorMessage } from '@/lib/utils';
import { dayFromISO, isoFromDay, lagosDay, lessonsAvailable } from '@/lib/drip';
import { grantAccess, grantToClass, importPlan, importProgramme, loadBundle, loadLibraryIndex, revokeAccess, type LibraryBundle, type LibraryIndexEntry } from '@/services/library';
import type { ClassRoom, Course, CourseEnrollment, Student, WithId } from '@/types/models';
import { useEffect } from 'react';

function nextSchoolDayISO(): string {
  let d = lagosDay(Date.now());
  while (((d + 3) % 7) >= 5) d += 1;
  return isoFromDay(d);
}

export function DailyLibraryPage() {
  const { profile, uid } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<'programmes' | 'learners'>('programmes');
  const [index, setIndex] = useState<LibraryIndexEntry[] | null>(null);
  const [indexErr, setIndexErr] = useState('');
  const courses = useCollection<Course>(C.courses, () => [where('drip', '==', true)], 'drip');
  const enrols = useCollection<CourseEnrollment>(C.courseEnrollments, () => [where('drip', '==', true)], 'drip');
  const classes = useCollection<ClassRoom>(C.classes, () => [], 'all');
  useEffect(() => { loadLibraryIndex().then(setIndex).catch((e) => setIndexErr(errorMessage(e))); }, []);

  const [preview, setPreview] = useState<{ entry: LibraryIndexEntry; bundle: LibraryBundle } | null>(null);
  const [busy, setBusy] = useState(false);
  const [grant, setGrant] = useState<WithId<Course> | null>(null);
  const [remove, setRemove] = useState<WithId<CourseEnrollment> | null>(null);

  const imported = useMemo(() => new Map(courses.data.map((c) => [c.id, c])), [courses.data]);

  const openPreview = async (entry: LibraryIndexEntry) => {
    setBusy(true);
    try { setPreview({ entry, bundle: await loadBundle(entry.file) }); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const doImport = async () => {
    if (!preview || !uid) return;
    setBusy(true);
    try {
      const r = await importProgramme(preview.bundle, { uid, name: profile?.displayName ?? 'Administrator' });
      toast.success(`${r.updated ? 'Updated' : 'Imported'} ${preview.entry.title}: ${r.writes} documents. No learner can see it until you give access.`);
      setPreview(null);
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const today = lagosDay(Date.now());
  const rosterByCourse = useMemo(() => {
    const m = new Map<string, WithId<CourseEnrollment>[]>();
    for (const e of enrols.data) m.set(e.courseId, [...(m.get(e.courseId) ?? []), e]);
    return m;
  }, [enrols.data]);

  return (
    <>
      <PageHeader title="Daily Library" description="Import the preschool curriculum, choose which learners can use it, and watch who has done today's lesson. One lesson opens per day." />
      <div className="mb-4"><Tabs tabs={[{ id: 'programmes', label: 'Programmes' }, { id: 'learners', label: `Learners (${enrols.data.length})` }]} value={tab} onChange={setTab} /></div>

      {tab === 'programmes' && (index === null && !indexErr ? <Spinner /> : indexErr ? <Card><CardBody><p className="text-sm text-danger">{indexErr}</p></CardBody></Card> : (
        <div className="grid gap-4 md:grid-cols-2">
          {(index ?? []).map((p) => {
            const c = imported.get(p.courseId);
            const people = rosterByCourse.get(p.courseId) ?? [];
            const doneToday = people.filter((e) => e.lastDoneDay === today).length;
            return (
              <Card key={p.courseId}><CardBody className="space-y-3">
                <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{p.title}</h3><p className="text-xs text-muted">{p.lessons} lessons · {p.modules} weeks</p></div>{c ? <Badge tone="ok">Imported</Badge> : <Badge>Not imported</Badge>}</div>
                {c && <p className="text-xs text-muted">{people.length} learner{people.length === 1 ? '' : 's'} · {doneToday} finished today's lesson</p>}
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" disabled={busy} onClick={() => void openPreview(p)}><Download className="mr-1 h-4 w-4" />{c ? 'Re-import' : 'Import…'}</Button>
                  {c && <Button size="sm" onClick={() => setGrant(c)}><UserPlus className="mr-1 h-4 w-4" />Give access</Button>}
                </div>
              </CardBody></Card>
            );
          })}
        </div>
      ))}

      {tab === 'learners' && (enrols.loading ? <Spinner /> : enrols.data.length === 0 ? <Card><EmptyState title="Nobody has access yet" description="Import a programme, then choose Give access." /></Card> : (
        <Card><TableWrap><thead><tr><Th>Learner</Th><Th>Programme</Th><Th>Starts</Th><Th>Opened</Th><Th>Done</Th><Th>Today</Th><Th /></tr></thead><tbody>
          {[...enrols.data].sort((a, b) => a.studentName.localeCompare(b.studentName)).map((e) => {
            const sd = e.startDay ?? today;
            const avail = lessonsAvailable(sd, today, e.schoolDaysOnly !== false);
            return (
              <tr key={e.id}><Td>{e.studentName}</Td><Td>{e.courseTitle}</Td><Td>{isoFromDay(sd)}{e.schoolDaysOnly === false ? '' : ' (Mon-Fri)'}</Td><Td>{Math.min(avail, e.totalLessons ?? avail)}</Td>
                <Td><div className="w-24"><Progress value={e.progressPct} /></div><span className="text-xs text-muted">{e.completedLessons} lessons</span></Td>
                <Td>{e.lastDoneDay === today ? <Badge tone="ok">Done</Badge> : avail <= e.completedLessons ? <Badge tone="info">Up to date</Badge> : <Badge tone="warn">Waiting</Badge>}</Td>
                <Td><Button variant="ghost" size="sm" aria-label={`Remove access for ${e.studentName}`} onClick={() => setRemove(e)}><Trash2 className="h-4 w-4" /></Button></Td></tr>
            );
          })}
        </tbody></TableWrap></Card>
      ))}

      <Dialog open={!!preview} onClose={() => setPreview(null)} title={`Import ${preview?.entry.title ?? ''}`} description="Dry run: nothing has been written yet." size="sm"
        footer={<><Button variant="outline" onClick={() => setPreview(null)}>Cancel</Button><Button disabled={busy} onClick={() => void doImport()}>{busy ? 'Importing…' : 'Import now'}</Button></>}>
        {preview && (() => { const p = importPlan(preview.bundle); return (
          <div className="space-y-2 text-sm"><p>This will write <strong>{p.writes}</strong> documents: 1 course, {p.modules} weeks, {p.lessons} lessons, {p.bodies} learner lesson pages and {p.guides} teacher guides.</p>
            <p className="text-muted">The course is created as restricted: only learners you give access to can see it. Teacher guides are never shown to learners. Importing again later updates the same documents and keeps all learner progress.</p>
            <p className="text-muted">All lessons are still marked draft: untested with children and awaiting specialist review.</p></div>); })()}
      </Dialog>

      {grant && <GrantDialog course={grant} courses={courses.data} classes={classes.data} onClose={() => setGrant(null)} />}
      <ConfirmDialog open={!!remove} onClose={() => setRemove(null)} title="Remove access?" message={`${remove?.studentName ?? 'This learner'} will no longer see ${remove?.courseTitle ?? 'this programme'}. Their finished lessons are kept for the school's records.`} confirmLabel="Remove access"
        onConfirm={async () => { if (!remove) return; try { await revokeAccess(remove.courseId, remove.uid); toast.success('Access removed'); } catch (e) { toast.error(errorMessage(e)); } setRemove(null); }} />
    </>
  );
}

function GrantDialog({ course, courses, classes, onClose }: { course: WithId<Course>; courses: WithId<Course>[]; classes: WithId<ClassRoom>[]; onClose: () => void }) {
  const toast = useToast();
  const [classId, setClassId] = useState('');
  const [whole, setWhole] = useState(true);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [start, setStart] = useState(nextSchoolDayISO());
  const [school, setSchool] = useState(true);
  const [allFour, setAllFour] = useState(false);
  const [busy, setBusy] = useState(false);
  const students = useCollection<Student>(C.students, () => (classId ? [where('classId', '==', classId)] : null), classId);
  const eligible = students.data.filter((s) => s.status === 'active' && s.studentUid);
  const stem = course.id.split('-').slice(0, 2).join('-'); // ela-rec
  const siblings = courses.filter((c) => c.id.startsWith(`${stem}-`));
  const targets = allFour ? siblings : [course];

  const run = async () => {
    setBusy(true);
    try {
      const o = { startISO: start, startDay: dayFromISO(start), schoolDaysOnly: school };
      let n = 0;
      for (const c of targets) {
        if (whole) n = await grantToClass(c, classId, o);
        else for (const s of eligible.filter((x) => picked.has(x.id))) { await grantAccess(c, { uid: s.studentUid, name: `${s.firstName} ${s.lastName}`, studentId: s.id, parentUids: s.parentUids }, o); n = picked.size; }
      }
      toast.success(`${n} learner${n === 1 ? '' : 's'} can now learn ${targets.length > 1 ? `${targets.length} programmes` : course.title}, starting ${start}.`);
      onClose();
    } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };
  const ready = !!classId && (whole ? eligible.length > 0 : picked.size > 0) && !!start;
  return (
    <Dialog open onClose={onClose} title={`Give access: ${course.title}`} size="md" footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button disabled={!ready || busy} onClick={() => void run()}>{busy ? 'Saving…' : 'Give access'}</Button></>}>
      <div className="space-y-3">
        <Field label="Class">{(a) => <Select {...a} value={classId} onChange={(e) => { setClassId(e.target.value); setPicked(new Set()); }}><option value="">Select…</option>{classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
        {classId && (students.loading ? <Spinner /> : <>
          <Checkbox label={`Everyone in the class (${eligible.length} with portal logins)`} checked={whole} onChange={(e) => setWhole(e.target.checked)} />
          {!whole && <div className="max-h-48 space-y-1 overflow-y-auto rounded border border-line p-2">{eligible.map((s) => <Checkbox key={s.id} label={`${s.firstName} ${s.lastName}`} checked={picked.has(s.id)} onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(s.id); else n.delete(s.id); return n; })} />)}{eligible.length === 0 && <p className="text-xs text-muted">No learners in this class have a portal login yet.</p>}</div>}
        </>)}
        <Field
  label="First lesson opens on"
  hint="Lesson 1 opens on this date; each later lesson opens one day after."
>
  {(a) => (
    <Input
      {...a}
      type="date"
      value={start}
      onChange={(e) => setStart(e.target.value)}
    />
  )}
</Field>        
<Checkbox label="School days only (Monday to Friday)" checked={school} onChange={(e) => setSchool(e.target.checked)} />
        {siblings.length > 1 && <Checkbox label={`Also give the other imported subjects of this level (${siblings.length} programmes in all)`} checked={allFour} onChange={(e) => setAllFour(e.target.checked)} />}
        <p className="text-xs text-muted">Learners who already have access keep their own start date and progress.</p>
      </div>
    </Dialog>
  );
}

