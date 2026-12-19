# AEL 2.7.3 – Teacher Content Contribution & Professional Approval

## Added
- Teacher-only `Học liệu` tab in `staff.html`.
- Teacher can select an assigned class, submit TXT/MD text content or paste AEL-formatted text, and save a draft.
- Server validates content through the existing parser before accepting the draft.
- The submitting teacher can self-approve or request revisions; the backend enforces ownership.
- `ContentSubmissions` sheet records submitter, class/group, type, title, source text, status, timestamps, version and review note.
- Admin can inspect the registry but cannot perform the professional approval action.

## Scope and important limitation
- This candidate records the professional submission and self-review workflow. It does **not** yet inject approved submissions into the student-facing lesson/exercise delivery pipeline. This is intentionally withheld because the current AEL batch/item delivery path is shared across research groups; publishing teacher material there without class-scoped delivery could contaminate TN1/TN2/DC. A separate class-scoped delivery integration and student UI are required before claiming student publication.
- Browser upload in this build supports TXT/MD only. DOCX/PDF extraction is not implemented in the teacher portal.
- No production deployment or live Apps Script/Sheets/Cloudflare test has been performed.
