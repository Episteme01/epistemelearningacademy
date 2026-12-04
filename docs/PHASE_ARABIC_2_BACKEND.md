# Arabic LMS, Phase 2: trusted grading and progression

Firestore rules cannot grade a quiz or prove a lesson was studied, and the Firebase project is not on the Blaze plan (no Cloud Functions).
So the Supabase Edge Function **`arabic`** is the only writer of Arabic progress. It verifies the Firebase login, applies the rules in
`supabase/functions/arabic/engine.ts`, and writes with the service account. Students can read their own progress but every client write is denied by the rules.

## What it enforces
- Access policy (programme on/off, free / restricted / enrolment, grants per student or class, revoke, per-level).
- Sequential unlocking: an item opens when every earlier mandatory item is done; a level opens only when the previous level (including its final assessment) is complete. Done items stay open for revision.
- Minimum study time per lesson (server clock), capped study time, streaks (Nigerian time).
- Assessments: pass mark, max attempts, cooldown, time limit (+20 s grace), automatic marking of objective questions, manual marking for writing/speaking, answer keys never sent before submission.
- Timed-out attempts still count; answers arriving after the deadline are not accepted.

## Firestore data (written by staff; all backend-only for progress)
| Document | Fields |
|---|---|
| `arabicConfig/settings` | `enabled` (bool), `mode` (`free` / `restricted` / `enrolment`) |
| `arabicAccess/user_{uid}` or `arabicAccess/class_{classId}` | `targetId`, `levelIds` (`["*"]` = all), `revoked` |
| `arabicLevels/{levelId}` | `title`, `order`, `published`, `finalAssessmentId`, `items: [{id, type: lesson/activity/assessment, title, mandatory, minSeconds, assessmentId}]` |
| `arabicAssessments/{id}` | `title`, `published`, `passMark`, `maxAttempts` (0 = unlimited), `cooldownMinutes`, `timeLimitSec`, `reveal` (`none` / `after_pass` / `always`), `questions: [{id, type, prompt, options, marks, ...}]` |
| `arabicAssessmentKeys/{id}` | `answers: { questionId: key }` (staff only; shapes below) |
| `arabicProgress/{uid}`, `arabicAttempts/{uid}_{assessmentId}_{n}` | written only by the function |

Question types and their keys: `mcq {correct: "b" | ["a","c"]}`, `truefalse {correct: true}`, `gap {accepted: [...], diacritics: "ignore" | "strict"}`,
`matching {pairs: {leftId: rightId}}` (partial credit), `ordering {order: [...]}`, `writing` / `speaking` (no key; marked by staff). Any key may carry `explanation`.

## Deploy (about 10 minutes)
1. Firebase console > Project settings > Service accounts. If you already added `FIREBASE_SERVICE_ACCOUNT` to Supabase for password resets, skip this step.
   Otherwise generate a private key and add the whole JSON as the Supabase secret `FIREBASE_SERVICE_ACCOUNT`.
2. Supabase secrets also need `FIREBASE_PROJECT_ID` (already set for the `files` function) and optionally `ALLOWED_ORIGINS`.
3. Supabase > Edge Functions > create `arabic`, paste `index.ts`, `engine.ts`, `fsvalue.ts`. With the CLI: `supabase functions deploy arabic --no-verify-jwt`. JWT verification must be OFF.
4. Deploy the rules: `firebase deploy --only firestore:rules` (additive: one new block before the default deny).
5. The app finds the function automatically at `<files URL minus /files>/arabic`. To override, set the GitHub variable `VITE_ARABIC_GATEWAY_URL`.

## Commands
```bash
npm run test                 # includes tests/arabic.test.ts
npm run typecheck
firebase deploy --only firestore:rules
```

## Not covered yet
Firestore rules are checked statically (tests/arabic.test.ts) but **not emulator-tested**. The Edge Function has been type-checked and its engine unit-tested; it has **not been run against a live Firebase project**.
Content (levels, lessons, assessments) is created in Phase 1/4 tooling; until then seed the documents above by hand to try it.
