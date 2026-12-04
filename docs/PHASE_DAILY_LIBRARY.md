# Phase: Daily Library (preschool curriculum as daily courses)

Status: written, **not yet run against live Firebase**. Type-check, vitest and rules emulator runs are still to do.

## What it does
- The 16 preschool programmes (Toddler, Nursery 1, Nursery 2, Reception x Numeracy, Literacy, Science, Social Habits) become 16 courses of 150 lessons (30 weeks as modules).
- A super admin or admin imports a programme (dry run first, explicit confirm) and chooses who can learn it (a whole class or chosen learners, a start date, school days only or every day).
- Learners see it under **My learning**. One lesson opens per day. Today's lesson must be finished before the next one can open, and tomorrow's cannot be opened early.
- Nothing is written to Firestore automatically. Import and access are explicit admin actions; ids are deterministic so repeating is safe.

## How the daily lock works (no Cloud Functions, free tier)
1. Enrolment holds `startDay` (Lagos day number) and `schoolDaysOnly`.
2. The learner claims a lesson by creating `lessonUnlocks/{uid_lessonId}`. Rules check, with the **server clock** (`request.time`, Africa/Lagos): lesson `seq` <= lessons opened so far, and the previous lesson is complete.
3. `lessonBodies/{lessonId}` (learner-safe page) is readable only when that unlock exists. `libraryGuides/{lessonId}` (answers, differentiation, reflection) is staff only.
4. Completing a drip lesson needs its unlock, is stamped with server time and cannot be undone by the learner.
The same arithmetic lives in `src/lib/drip.ts` (tested in `tests/drip.test.ts`) and in the rules (`dripCount`). Keep them in step.

## Defaults and behaviour
- School days only (Mon-Fri) unless unticked. Saturday and Sunday open nothing.
- If a learner misses a day they stay on the same lesson, then can catch up one lesson at a time (each still needs the previous one finished).
- A device clock change does not matter: the server clock decides.
- Learner-facing extras: Today card, streak, sticker book, "Read to me" (browser speech, en-GB).

## Firestore additions
`lessonUnlocks`, `lessonBodies`, `libraryGuides`; `courses.drip/totalLessons/programmeId`; `lessons.seq/prevLessonId/sourceId`; `courseEnrollments.drip/startDay/schoolDaysOnly/lastDoneDay/lastSeq`.

## Deploy steps
1. Publish `firebase/firestore.rules` (Firebase console, Rules).
2. Push the files to GitHub; Pages rebuilds. The bundles are static files in `public/curriculum-library/`.
3. Sign in as super admin, **Daily Library**, import a programme, then Give access.
4. Test with one learner login first. Regenerate bundles with `node tools/export-portal.mjs ../public/curriculum-library` from `ela-curriculum/`.

## Known limits
- Parents cannot read lesson pages (only learner logins). Add later if preschoolers use a parent's login.
- `lastDoneDay` is written by the learner's device and is for the admin pulse only.
- All lesson content is draft: untested with children, no specialist review, provisional standards alignment.
