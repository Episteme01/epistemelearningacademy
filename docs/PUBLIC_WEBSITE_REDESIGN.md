# ELA Public Website Redesign

## Visual direction
- Forest green `#0B3D2E`, muted gold `#C8A45A`, warm cream and white.
- Poppins headings and Inter body text.
- Islamic-values-aligned imagery: modest, respectful, family-friendly; prefer people-free study, technology, books, architecture and learning environments where suitable.
- Welcome learners from all backgrounds; Islamic Studies remains an elective programme for families who choose it.

## New generated programme imagery
All new programme images are in `public/images/redesign/` and are WebP assets:
- academic-learning.webp
- islamic-studies.webp
- coding-programming.webp
- ict-graphics.webp
- skills-english.webp
- mentorship-planning.webp
- educational-consultation.webp
- curriculum-development.webp
- digital-learning.webp

These assets are people-free educational still-life scenes, generated for ELA's green, gold and cream visual direction. Review each asset in context before production deployment.

## Implementation
- Homepage composition updated in `src/features/public/pages.tsx`.
- Programme default content and imagery updated in `src/features/public/content.ts`.
- Asset paths added in `src/config/brand.ts` (`IMAGES.redesign`). `BRAND.website` was left at its original value after the compatibility audit.
- CMS-managed homepage hero title, subtitle, image, CTA and intro fields remain in use.
- Published programme records retain their CMS titles, summaries and links. A CMS record keeps its own image; only a record still pointing at one of the old default posters gets the new visual.
- Firebase, Firestore, admissions, portal routes, CMS, LMS, EMS, CBT, Live Classroom, Paystack and Supabase integrations were not intentionally changed.

## Verification status
The source archive did not include a package lockfile or installed dependencies. `npm ci` therefore could not run, and `npm install` did not complete within the available execution window. Run the following in the repository after installing dependencies:

```bash
npm install
npm run typecheck
npm run test
npm run build
```

Then manually test desktop and mobile navigation, homepage links, Firestore CMS overrides, admissions submission, WhatsApp, course visibility, and all portal routes before deploying.

## Compatibility audit corrections (Dec 2026)
1. Restored `<SpotlightSection />` on the homepage. The redesign had dropped it but left the import, which fails `tsc` (`noUnusedLocals`) and therefore `npm run build`, and it hid the CMS-managed Spotlight posts.
2. The hero's second button now uses the CMS `secondaryLabel`/`secondaryLink` again (the redesign hard-coded it).
3. Programme images: a CMS-set image is no longer overridden.
4. `BRAND.website` restored to the original GitHub Pages URL (used for og:image).
5. `Globe2` icon replaced by `Globe` (stable across lucide-react 0.x).
