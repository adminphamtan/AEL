# Staging checklist – AEL 2.5.8

## A. Data and deployment safety
- [ ] Backup live Google Sheet and Apps Script source.
- [ ] Confirm existing Script Properties remain unchanged.
- [ ] Confirm `frontend/js/config.js` points to the existing Apps Script Web App `/exec` URL.
- [ ] Deploy backend as a new Apps Script version.
- [ ] Publish the full frontend folder to the existing Cloudflare Pages project.
- [ ] Confirm `/` and `welcome.html` load over HTTPS.

## B. First login and onboarding
- [ ] Test a fresh TN1 student account.
- [ ] Test a fresh TN2 student account.
- [ ] Test a fresh ĐC student account.
- [ ] Confirm all three see the same four onboarding steps.
- [ ] Try and skip Mini Challenge; verify no SkillEvidence, quiz, placement or ability score is created.
- [ ] Complete onboarding and confirm the account enters the existing placement flow.
- [ ] Log out and back in; confirm completed onboarding is not repeated.

## C. Existing learning workflows
- [ ] Complete placement with test accounts.
- [ ] Verify TN1 interactive practice prioritizes evidence-based skill.
- [ ] Verify TN2 uses fixed rotation.
- [ ] Verify ĐC cannot open AEL interactive practice.
- [ ] Verify all six activity types and all three interactive modes.
- [ ] Verify existing AI Coach, Writing, Speaking, Word-to-Dialogue and teacher workflows.

## D. Individual and group growth
- [ ] Enter test-only Pre and Post objective quiz scores.
- [ ] Enter test-only Speaking and Writing rubric scores for the same rounds.
- [ ] Verify each student sees only their own report.
- [ ] Verify missing domains show “–”, not zero.
- [ ] Verify Late score appears when available.
- [ ] Verify teacher-only Research Analytics works with the teacher key.
- [ ] Verify each group's Pre/Post means and mean change use the same paired cases and show `n`.
- [ ] Export Orientation and AdaptationHistory CSVs.

## E. Research controls
- [ ] Check participant assignment and class distribution against the approved protocol.
- [ ] Ensure TN1/TN2 use comparable learning time and the same interaction bank/types.
- [ ] Confirm control-group procedures match the approved protocol.
- [ ] Review all learning items and scoring rubrics.
- [ ] Confirm consent and privacy procedures before real student data collection.

A completed technical checklist does not establish psychometric validity or research efficacy. Formal data collection requires supervisor/research-team approval.
