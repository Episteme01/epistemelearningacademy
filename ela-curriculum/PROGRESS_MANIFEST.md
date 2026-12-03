# Progress manifest

Updated at the end of every batch. Counts come from `tools/validate.mjs`; see `validation/completeness-report.md`.

## Totals (target 16 programmes, 480 weeks, 2,400 lessons)

| Item | Done | Target |
| --- | --- | --- |
| Programmes complete | 14 (all four Toddler subjects; all four Nursery 1 subjects; all four Nursery 2 subjects; Reception Numeracy and Literacy; all draft) | 16 |
| Programme frameworks written | 14 (all Toddler, Nursery 1 and Nursery 2 subjects and Reception Numeracy and Literacy; each with 30-week scope and sequence) | 16 |
| Weekly plans | 420 | 480 |
| Daily lessons | 2,100 | 2,400 |

## Batch log

| Batch | Content | Validation | Notes |
| --- | --- | --- | --- |
| 0 | Repository audit, framework documents, schemas, validator, progression matrix, shared files | Validator run: 0 errors (ajv JSON Schema), 8 warnings | Standards sources only partly verified (see SOURCE_REGISTER.md) |
| 1a | Toddler Numeracy: framework, 30-week scope and sequence, Term 1 Weeks 1 to 5 (25 lessons) | Passes validator; 8 warnings for short lesson presentations in Weeks 3 to 5 | Status draft. Weeks 3 to 5 are thinner than Weeks 1 and 2 and should be enriched |
| 1b | Toddler Numeracy Term 1 Weeks 6 to 10 (25 lessons) and the Term 1 scheme of work | Passes validator; 11 warnings in total for short Day 5 presentations | Status draft. Weeks 3 to 5 still to be enriched |
| 2 | Toddler Numeracy Term 2 complete: Weeks 1 to 10 (50 lessons) and Term 2 scheme of work | Passes validator (0 errors); warnings are short Day 5 presentations | Status draft |
| 3 | Toddler Numeracy Term 3 (Weeks 1 to 10, 50 lessons) and Term 3 scheme of work. Toddler Numeracy now has all 150 lessons | Passes validator (0 errors); 24 warnings, all short lesson presentations | Status draft. Programme is structurally complete, not yet reviewed or enriched |
| 4 | Toddler Literacy complete: framework, 30-week scope, phonics sequence (shared/phonics-sequence.md), Terms 1 to 3 (150 lessons) and term schemes of work. Also the portal importer (in the app repo, not in this folder) | Passes validator (0 errors, ajv JSON Schema); 57 warnings across both programmes, mostly short Day 5 presentations | Status draft. Weeks are untested with children and unreviewed by an early-years specialist |
| 5 | Toddler Science complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work | Passes validator (0 errors); 105 warnings across three programmes, mostly short Day 5 presentations | Status draft. Untested with children; science activities need a safety read-through by the school |
| 6 | Toddler Social Habits complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work. The Toddler class is now complete (600 lessons) | Passes validator (0 errors); 205 warnings across four programmes, mostly short Day 5 presentations | Status draft. Week 6 of Term 3 (body safety) must be checked against the school safeguarding policy and shared with parents before use; untested with children |
| 7 | Nursery 1 Numeracy complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work | Passes validator (0 errors); 324 warnings across five programmes, mostly short Day 5 presentations | Status draft. Money week uses play money only; untested with children |
| 8 | Nursery 1 Literacy complete: framework, 30-week scope following the ELA phonics sequence (Set 1 in Term 1, Set 2 in Term 2, Set 3 in Term 3), Terms 1 to 3 (150 lessons) and term schemes of work | Passes validator (0 errors); 364 warnings across six programmes, mostly short Day 5 presentations | Status draft. Pure-sound pronunciation and the decodable word lists need a phonics-trained teacher's check; the sample stories (The Hen and the Seed, Dog Looks for His Drum) are ELA originals; untested with children |
| 9 | Nursery 1 Science complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work | Passes validator (0 errors); 406 warnings across seven programmes, mostly short Day 5 presentations | Status draft. Untested with children. Water, seeds, magnets, sun, soil, litter and tasting activities need a school safety read-through (large magnets only; no looking at the sun; gloves and hand-washing) |
| 10 | Nursery 1 Social Habits complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work. The Nursery 1 class is now complete (600 lessons) | Passes validator (0 errors); 440 warnings across eight programmes, mostly short Day 5 presentations | Status draft. Term 3 Week 6 (body safety) must be checked against the school safeguarding policy and shared with parents before use; Term 3 Week 4 and Week 9 visits need arranging in advance |
| 11 | Nursery 2 Numeracy complete: framework, 30-week scope, Terms 1 to 3 (150 lessons) and term schemes of work (batches 11 and 12) | Passes validator (0 errors); 471 warnings across nine programmes, mostly short Day 5 presentations | Status draft. Play money only in Term 3 Week 3; shop and market activities need classroom set-up; water and sand play in Term 2 Week 9 need trays and mopping supervision |
| 12 | Nursery 2 Literacy complete: framework, 30-week scope following shared/phonics-sequence.md (Set 4 in Term 1, Set 5 in Term 2, digraphs sh ch th ng in Term 3), Terms 1 to 3 (150 lessons) and term schemes of work | Passes validator (0 errors); 501 warnings across ten programmes, mostly short Day 5 presentations | Status draft. Needs a phonics-trained teacher to check pure-sound guidance, especially /h/, /ks/, /kw/, /th/ and /ng/. Original rhyme (Wet Dog on a Log) and story (Ade and the Lost Hen) were written for ELA and should be read aloud once before use. The tricky words he, me, be, is, his, has, we, you, they, are, was and all are ELA's choice, not from a named scheme |
| 13 | Nursery 2 Science complete: framework, 30-week scope (five strands), Terms 1 to 3 (150 lessons) and term schemes of work (batches 13 and 14) | Passes validator (0 errors); 529 warnings across eleven programmes, mostly short Day 5 presentations | Status draft. Untested with children. Practicals involving water, ice, balloons (teacher only), clay, torches and sealed batteries, filters, garden work and litter picking need a school safety read-through; the electricity-safety week uses pictures and a sealed torch only, with no mains equipment. |
| 14 | Nursery 2 Social Habits complete: framework, 30-week scope (six strands), Terms 1 to 3 (150 lessons) and term schemes of work. The Nursery 2 class is now complete (600 lessons) | Passes validator (0 errors); 559 warnings across twelve programmes, mostly short Day 5 presentations | Status draft. Untested with children. T3 Week 6 (staying safe and body safety) needs a safeguarding lead check and a parent notice before teaching. Week 7 (Nigeria) uses only the flag colours and the school's own routines, with no anthem or pledge wording. Week 8 (culture, festivals and beliefs) needs parent input and allergy and dietary checks. Bullying, anger and worry lessons use puppets and stories only; staff must follow the school pastoral and safeguarding policy for any real disclosure. |
| 15 | Reception Numeracy complete: framework, 30-week scope (five strands), Terms 1 to 3 (150 lessons) and term schemes of work (batch 16) | Passes validator (0 errors); 593 warnings across thirteen programmes, mostly short Day 5 presentations | Status draft. Untested with children. Money weeks (T3 Week 3) use play money only and never real coins or notes; sharing and grouping, pouring and garden weeks use play fruit, counters, dry rice or sand rather than real food, with spills mopped and no tasting of plants; time, solid shapes and garden lessons need a school safety read-through (clean smooth tins, low ramps, supervised outdoor area, hats and handwashing); surveys avoid food and health questions. Teachers staple the maths book, never children. |
| 16 | Reception Literacy complete: framework, 30-week scope (five strands), Terms 1 to 3 (150 lessons) and term schemes of work (batch 17). Follows shared/phonics-sequence.md: ai, ee, igh, oa in Term 1; long and short oo, two-syllable words, s endings in Term 2; consonant clusters, tricky words and punctuation in Term 3 | Passes validator (0 errors); 624 warnings across fourteen programmes, mostly short Day 5 presentations | Status draft. Untested with children. Vowel digraph pronunciation (including the two sounds of oo and the three-letter igh) must be checked by a phonics-trained teacher before teaching. Tricky words, stories (Ade and the Goat) and the moon poem are original ELA text; no published rhymes or books are reproduced. Stories, poems and cards for families avoid home addresses and phone numbers; the book-handling, sand-tray, dry-wipe pen and display-pin notes in the lessons need a school safety read-through. Teachers staple books and pin displays, never children. |

## Remaining for Toddler Numeracy and Literacy

- Enrich Term 1 Weeks 3 to 5 and the Day 5 lessons flagged by the validator
- Enrich short Day 5 and review lessons in Toddler Literacy, Science and Social Habits all Nursery 1 subjects and all Nursery 2 subjects (same validator warning)
- Check the phonics sequence and the pure-sound pronunciation guidance with a phonics-trained teacher

## Remaining programmes (not started)

Reception Science and Social Habits. Each needs a framework, scope and 150 lessons.

## Status of everything written

`draft`. No reviewer has approved any content. Standards alignment is provisional.
