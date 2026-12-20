# AEL 2.7.5 STAGING

Teacher Content Studio & Class Research Management — staging candidate, not production release.

## Included in this package
- Teacher Content Studio in `frontend/staff.html`: parser preview, create/update drafts, self-review, version history, restore as new draft, publish and revoke.
- Class grade metadata UI for grades 10/11/12; blank legacy grade values are preserved.
- Student-facing published-material catalog/open page at `frontend/materials.html` linked from the student home page.
- Backend APIs and additive sheet initialization already present in `backend/Code.gs`.
- Research algorithm remains `confidence-shadow-1.0`.

## Important limitations
- Editor is template/text based; not a visual question-by-question authoring interface.
- DOCX/PDF import/OCR not included.
- No grade-stratified analytics or within-class individual TN1/TN2/DC allocation.
- Automated local mock tests do not prove Apps Script/Sheets/Cloudflare production behavior.

## Deployment safety
1. Do not connect this package to the production `main` branch or overwrite the current Worker.
2. Create a separate Git branch/repository and separate Apps Script staging deployment bound to a cloned test spreadsheet.
3. Configure the staging frontend API URL in `frontend/js/config.js` only for the staging deployment.
4. Use synthetic test accounts/data first. Never import real student data until school approval, parental consent/student assent, and provider/data safeguards are verified.
5. Test teacher ownership, group/class scoping, publication, revoke, and student access denial after revoke.
6. Only consider a supervised pilot after staging integration tests pass and the research lead approves the protocol.
