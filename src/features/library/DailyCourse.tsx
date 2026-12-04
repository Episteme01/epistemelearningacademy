// Learner view of a Daily Library course: today's lesson, a calendar of weeks, sticker book and streak.
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { where } from 'firebase/firestore';
import { CheckCircle2, Clock, Lock, Play, Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader, PageHeader } from '@/components/ui/card';
import { Badge, EmptyState, Progress, Spinner } from '@/components/ui/data';
import { useToast } from '@/components/ui/overlay';
import { Rich } from '@/features/public/pages';
import { useAuth } from '@/features/auth/AuthContext';
import { useCollection, useDocument } from '@/hooks/useFirestore';
import { C } from '@/config/collections';
import { errorMessage } from '@/lib/utils';
import { isoFromDay, lagosDay, lessonState, lessonsAvailable, nextSeq, openingDay, streakDays } from '@/lib/drip';
import { claimUnlock, completeDaily, fetchBody } from '@/services/library';
import type { Course, CourseEnrollment, CourseModule, Lesson, LessonUnlock } from '@/types/models';

const STICKERS = ['⭐', '🌟', '🦁', '🐘', '🌳', '🚀', '🦋', '🌈', '🍎', '🐢', '🎈', '🏅'];
const sticker = (seq: number) => STICKERS[seq % STICKERS.length]!;

const plain = (html: string) => html.replace(/<\/(li|p|h3)>/g, '. ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

export function DailyCoursePage() {
  const { id = '' } = useParams();
  const { uid } = useAuth();
  const toast = useToast();
  const course = useDocument<Course>(C.courses, id);
  const enr = useDocument<CourseEnrollment>(C.courseEnrollments, uid ? `${id}_${uid}` : null);
  const mods = useCollection<CourseModule>(C.modules, () => [where('courseId', '==', id)], id);
  const lessons = useCollection<Lesson>(C.lessons, () => [where('courseId', '==', id)], id);
  const prog = useCollection<{ lessonId: string; completedAt?: { toMillis?: () => number } }>(C.lessonProgress, () => (uid ? [where('uid', '==', uid), where('courseId', '==', id)] : null), `${uid}${id}`);
  const unlocks = useCollection<LessonUnlock>(C.lessonUnlocks, () => (uid ? [where('uid', '==', uid), where('courseId', '==', id)] : null), `u${uid}${id}`);
  const [now, setNow] = useState(Date.now());
  const [openId, setOpenId] = useState('');
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t); }, []);
  useEffect(() => () => { try { window.speechSynthesis?.cancel(); } catch { /* not supported */ } }, []);

  const bySeq = useMemo(() => new Map(lessons.data.map((l) => [l.seq ?? 0, l])), [lessons.data]);
  const doneIds = useMemo(() => new Set(prog.data.map((p) => p.lessonId)), [prog.data]);
  const doneSeqs = useMemo(() => new Set(lessons.data.filter((l) => doneIds.has(l.id)).map((l) => l.seq ?? 0)), [lessons.data, doneIds]);
  const unlockedIds = useMemo(() => new Set(unlocks.data.map((u) => u.lessonId)), [unlocks.data]);

  if (course.loading || enr.loading || lessons.loading) return <Spinner />;
  if (!course.data || !enr.data || enr.data.startDay === undefined) return <EmptyState title="Course unavailable" description="You may not have been given access yet. Ask your school." />;

  const e = enr.data;
  const total = course.data.totalLessons ?? lessons.data.length;
  const today = lagosDay(now);
  const school = e.schoolDaysOnly !== false;
  const available = lessonsAvailable(e.startDay!, today, school);
  const state = (seq: number) => lessonState({ seq, available, doneSeqs });
  const next = nextSeq(total, doneSeqs);
  const nextLesson = next ? bySeq.get(next) : undefined;
  const completedDays = prog.data.map((p) => (p.completedAt?.toMillis ? lagosDay(p.completedAt.toMillis()) : -1)).filter((d) => d >= 0);
  const streak = streakDays(completedDays, today, school);

  const open = async (l: Lesson & { id: string }) => {
    setBusy(true); stop();
    try {
      if (!unlockedIds.has(l.id)) await claimUnlock(e, l);
      const b = await fetchBody(l.id);
      setHtml(b?.html ?? '<p>This lesson page is not available yet.</p>'); setOpenId(l.id);
    } catch (err) { toast.error(`Could not open the lesson yet. ${errorMessage(err)}`); } finally { setBusy(false); }
  };
  const stop = () => { try { window.speechSynthesis?.cancel(); } catch { /* not supported */ } setSpeaking(false); };
  const read = () => {
    if (!html) return;
    try {
      if (speaking) { stop(); return; }
      const u = new SpeechSynthesisUtterance(plain(html)); u.lang = 'en-GB'; u.rate = 0.85; u.onend = () => setSpeaking(false);
      window.speechSynthesis.speak(u); setSpeaking(true);
    } catch { toast.error('Reading aloud is not supported on this device.'); }
  };
  const finish = async (l: Lesson & { id: string }) => {
    setBusy(true); stop();
    try { await completeDaily(e, l, doneSeqs.size, total); toast.success(`Well done! You earned a ${sticker(l.seq ?? 0)} sticker.`); setOpenId(''); setHtml(null); } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const openLesson = lessons.data.find((l) => l.id === openId);
  const todayCard = (() => {
    if (!next || !nextLesson) return <p className="text-sm">You have finished every lesson. Amazing work! 🎉</p>;
    const st = state(next);
    if (st === 'open') return <><p className="text-xs uppercase tracking-wide text-muted">Today's lesson</p><h3 className="text-lg font-semibold">{nextLesson.title}</h3><Button className="mt-3" disabled={busy} onClick={() => void open(nextLesson)}><Play className="mr-1 h-4 w-4" />Start today's lesson</Button></>;
    return <><p className="text-sm font-medium">All done for today. ✅</p><p className="mt-1 text-sm text-muted">Your next lesson, "{nextLesson.title}", opens on {isoFromDay(openingDay(e.startDay!, next, school))}. Come back then!</p></>;
  })();

  return (
    <>
      <PageHeader title={course.data.title} description="One short lesson opens each day." actions={<div className="w-44"><Progress value={e.progressPct} /><p className="mt-1 text-right text-xs text-muted">{e.completedLessons} of {total} lessons</p></div>} />
      {today < e.startDay! && <Card className="mb-4"><CardBody><p className="text-sm">Your first lesson opens on {isoFromDay(e.startDay!)}.</p></CardBody></Card>}
      <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
        <div className="space-y-4">
          <Card><CardBody>{todayCard}<p className="mt-3 text-xs text-muted">Streak: {streak} day{streak === 1 ? '' : 's'} 🔥</p></CardBody></Card>
          <Card><CardHeader title={`Sticker book (${doneSeqs.size})`} /><CardBody><div className="flex flex-wrap gap-1.5 text-2xl" aria-label="Your stickers">{[...doneSeqs].sort((a, b) => a - b).map((s) => <span key={s} title={bySeq.get(s)?.title}>{sticker(s)}</span>)}{doneSeqs.size === 0 && <p className="text-sm text-muted">Finish a lesson to earn your first sticker.</p>}</div></CardBody></Card>
          <Card className="max-h-[50vh] overflow-y-auto"><CardHeader title="All lessons" />{[...mods.data].sort((a, b) => a.order - b.order).map((m) => (
            <div key={m.id}><p className="bg-cream px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted">{m.title}</p>
              <ul>{lessons.data.filter((l) => l.moduleId === m.id).sort((a, b) => a.order - b.order).map((l) => { const st = state(l.seq ?? 0); return (
                <li key={l.id}><button disabled={busy || (st !== 'open' && st !== 'done')} onClick={() => void open(l)} className={`flex w-full items-center gap-2 px-4 py-2 text-left text-sm ${st === 'open' || st === 'done' ? 'hover:bg-cream' : 'text-muted'} ${openId === l.id ? 'bg-forest-50 font-medium' : ''}`}>
                  {st === 'done' ? <CheckCircle2 className="h-4 w-4 text-ok" /> : st === 'open' ? <Play className="h-4 w-4 text-gold-600" /> : st === 'waiting' ? <Clock className="h-4 w-4" /> : <Lock className="h-4 w-4" />}<span className="flex-1">{l.title}</span>
                  {st === 'waiting' && <Badge>{isoFromDay(openingDay(e.startDay!, l.seq ?? 0, school))}</Badge>}</button></li>); })}</ul></div>))}</Card>
        </div>
        <Card>{!openLesson || html === null ? <EmptyState title="Pick today's lesson" description="Press Start today's lesson. Finished lessons can be opened again any time." /> : (
          <CardBody className="space-y-5"><div className="flex items-start justify-between gap-2"><h2 className="text-xl font-semibold">{openLesson.title}</h2><Button variant="outline" size="sm" onClick={read}>{speaking ? <VolumeX className="mr-1 h-4 w-4" /> : <Volume2 className="mr-1 h-4 w-4" />}{speaking ? 'Stop' : 'Read to me'}</Button></div>
            <Rich html={html} />
            <div className="border-t border-line pt-4">{doneSeqs.has(openLesson.seq ?? 0) ? <Badge tone="ok">Finished</Badge> : <Button variant="gold" disabled={busy} onClick={() => void finish(openLesson)}>I have finished this lesson</Button>}</div></CardBody>)}</Card>
      </div>
    </>
  );
}
