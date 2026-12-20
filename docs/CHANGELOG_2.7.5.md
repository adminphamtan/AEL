# AEL 2.7.5 – Teacher Content Studio & Class Research Management (Staging)

## Implemented
- Teacher authoring workspace with AEL text templates, parser preview, draft creation, owner-only edit and self-review.
- Additive content version snapshots, version history and restore-as-new-draft.
- Class-scoped publication and revocation with exact class/group/version binding.
- Student class materials page and server-side authorization for catalog/open operations.
- Publishing requires explicit teacher confirmation of protocol compatibility; publishing intervention content to DC is blocked.
- Class grade metadata for grades 10, 11 and 12; existing academic-year field retained.
- Preserved `confidence-shadow-1.0` and existing global lesson/bank flow.

## Not implemented / not release claims
- Visual question-by-question authoring and fully interactive student rendering.
- DOCX/PDF ingestion and OCR.
- Grade-stratified research analytics.
- Within-class individual TN1/TN2/DC assignment and assignment history.
- Production Apps Script/Sheets/Cloudflare, load, security and cross-browser validation.

This package is a staging candidate for supervised technical and expert review only. Do not use it as a production release or as proof of learning effectiveness.

## Staging integration update (2026-12-20)
- Replaced the teacher's TXT/MD-only submission screen with an integrated Content Studio workflow: parser preview, draft save/update, owner-scoped edit, self-review, version history, restore-as-new-draft, publish confirmation and revoke controls.
- Added grade 10/11/12 selection and grade display to class management. Existing class grade remains blank unless explicitly assigned; no grade is inferred from class name.
- Added student-facing `materials.html` catalog/open page and a link from the student home page. Server-side class/group checks remain authoritative; revoked or mismatched publications cannot be opened.
- The authoring editor still uses the existing AEL text-template parser. A visual per-question builder, DOCX/PDF import/OCR, grade-stratified analytics and within-class individual assignment remain out of scope for this staging build.
