// Exports the built curriculum as portal bundles (static JSON). Run from ela-curriculum/:
//   node tools/export-portal.mjs <outDir>      e.g. node tools/export-portal.mjs ../public/curriculum-library
// Nothing is written to Firestore. The portal's admin "Daily Library" page reads these files and
// imports them only when a super admin confirms.
//
// Learner body  -> goals, words, board, pictures, slides, activity steps, safety, home link  (no answers, no teacher notes)
// Teacher guide -> starter, teacher/learner activities, differentiation, assessment + expected answers, reflection
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.resolve(process.argv[2] || path.join(root, 'portal-export'));
const CLASSES = { toddler: ['TOD', 'Toddler'], 'nursery-1': ['N1', 'Nursery 1'], 'nursery-2': ['N2', 'Nursery 2'], reception: ['REC', 'Reception'] };
const SUBJECTS = { numeracy: ['NUM', 'Numeracy'], literacy: ['LIT', 'Literacy'], science: ['SCI', 'Science'], 'social-habits': ['SOC', 'Social Habits'] };

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ul = (a) => (a && a.length ? `<ul>${a.map((x) => `<li>${esc(typeof x === 'string' ? x : x.text ?? x.title ?? JSON.stringify(x))}</li>`).join('')}</ul>` : '');
const ol = (a) => (a && a.length ? `<ol>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '');
const h = (t) => `<h3>${esc(t)}</h3>`;
const pad = (n) => String(n).padStart(2, '0');

function slideText(s) {
  if (typeof s === 'string') return s;
  return [s.title, s.text, ...(s.bullets ?? [])].filter(Boolean).join(' - ');
}

function learnerBody(l) {
  const lf = l.learnerFacing ?? {};
  const parts = [];
  parts.push(`<p><strong>Today we will:</strong></p>${ul(l.objectives)}`);
  if (l.successCriteria?.length) parts.push(h('I can...') + ul(l.successCriteria));
  if (l.vocabulary?.length) parts.push(h('Words to know') + ul(l.vocabulary));
  if (lf.boardContent?.length) parts.push(h('On the board') + `<div class="board">${lf.boardContent.map((b) => `<p><strong>${esc(b)}</strong></p>`).join('')}</div>`);
  if (lf.pictures?.length) parts.push(h('Look at the pictures') + ul(lf.pictures));
  if (l.presentation?.length) parts.push(h('Lesson slides') + ol(l.presentation.map(slideText)));
  if (l.practical) {
    parts.push(h(`Let us try: ${l.practical.title}`) + ol(l.practical.steps) + (l.practical.safety ? `<p><em>Stay safe: ${esc(l.practical.safety)}</em></p>` : ''));
  }
  if (l.conclusion) parts.push(h('To finish') + `<p>${esc(l.conclusion)}</p>`);
  if (l.homeConnection) parts.push(h('At home') + `<p>${esc(l.homeConnection)}</p>`);
  return parts.join('\n');
}

function teacherGuide(l) {
  const parts = [];
  if (l.previousKnowledge) parts.push(h('Previous knowledge') + `<p>${esc(l.previousKnowledge)}</p>`);
  if (l.resources?.length) parts.push(h('Resources') + ul(l.resources));
  if (l.starter) parts.push(h('Starter') + `<p>${esc(l.starter)}</p>`);
  if (l.teacherActivities?.length) parts.push(h('Teacher activities') + ul(l.teacherActivities));
  if (l.learnerActivities?.length) parts.push(h('Learner activities') + ul(l.learnerActivities));
  if (l.differentiation) parts.push(h('Differentiation') + `<p><strong>Support:</strong> ${esc(l.differentiation.support)}</p><p><strong>Extension:</strong> ${esc(l.differentiation.extension)}</p>`);
  if (l.assessment) {
    parts.push(h('Assessment') + `<p>${esc(l.assessment.method)}</p>`);
    if (l.assessment.questions?.length) parts.push(`<ul>${l.assessment.questions.map((q) => `<li>${esc(q.question)} <em>(expected: ${esc(q.expected)})</em></li>`).join('')}</ul>`);
  }
  if (l.expectedOutcomes?.length) parts.push(h('Expected outcomes') + ul(l.expectedOutcomes));
  if (l.teacherReflection?.length) parts.push(h('Teacher reflection') + ul(l.teacherReflection));
  return parts.join('\n');
}

const index = [];
fs.mkdirSync(out, { recursive: true });
for (const [cdir, [ccode, cname]] of Object.entries(CLASSES)) {
  for (const [sdir, [scode, sname]] of Object.entries(SUBJECTS)) {
    const dir = path.join(root, 'preschool', cdir, sdir);
    if (!fs.existsSync(dir)) continue;
    const courseId = `ela-${ccode}-${scode}`.toLowerCase();
    const modules = []; const lessons = []; const bodies = {}; const guides = {};
    let prev = '';
    for (const t of [1, 2, 3]) {
      for (let w = 1; w <= 10; w++) {
        const f = path.join(dir, `term-${t}`, `week-${pad(w)}.json`);
        if (!fs.existsSync(f)) continue;
        const wk = JSON.parse(fs.readFileSync(f, 'utf8'));
        const mid = `${courseId}-t${t}w${pad(w)}`;
        modules.push({ id: mid, courseId, title: `Term ${t}, Week ${w}: ${wk.title}`, order: (t - 1) * 10 + w });
        for (const l of wk.lessons) {
          const lid = `${mid}d${l.day}`;
          const seq = ((t - 1) * 10 + (w - 1)) * 5 + l.day;
          lessons.push({ id: lid, courseId, moduleId: mid, title: l.title, order: l.day, seq, prevLessonId: prev, type: 'text', durationMin: l.durationMin, week: w, term: t, day: l.day, sourceId: l.id });
          bodies[lid] = { courseId, lessonId: lid, seq, html: learnerBody(l) };
          guides[lid] = { courseId, lessonId: lid, seq, html: teacherGuide(l) };
          prev = lid;
        }
      }
    }
    if (!lessons.length) continue;
    const course = {
      id: courseId, title: `${cname} ${sname}`, slug: courseId, category: 'Preschool', level: cname,
      description: `${cname} ${sname}: one short lesson a day, ${lessons.length} lessons across three terms. Each lesson opens on its day.`,
      drip: true, totalLessons: lessons.length, programmeId: `${ccode}-${scode}`,
    };
    fs.writeFileSync(path.join(out, `${courseId}.json`), JSON.stringify({ course, modules, lessons, bodies, guides }));
    index.push({ courseId, title: course.title, class: cname, subject: sname, lessons: lessons.length, modules: modules.length, file: `${courseId}.json` });
  }
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify({ generated: new Date().toISOString(), note: 'Draft curriculum. Import is an explicit admin action.', programmes: index }, null, 1));
console.log(`exported ${index.length} programmes to ${out}`);
