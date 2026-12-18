# Migration guide – AEL 2.5.7 → 2.5.8

## Before changing anything
- Export/back up the live Google Sheet.
- Save a copy of the current Apps Script project.
- Record the current Web App `/exec` URL and deployment version.
- Keep existing Script Properties (`TEACHER_KEY`, `SECRET`, `GEMINI_KEY`, `MODEL`, `DIARY_KEY`, and any other configured properties).

## Backend
1. Open the Apps Script project attached to the current production Google Sheet.
2. Replace the server source with `Code.gs_2.5.8`.
3. Save and deploy as a new version of the existing Web App.
4. Do not create a new spreadsheet for an in-place upgrade.

## Frontend
1. Publish the contents of the `frontend/` folder to the existing Cloudflare Pages project.
2. Verify `frontend/js/config.js` contains the existing Apps Script Web App URL ending in `/exec`.
3. Do not publish a placeholder API URL.

## New sheets
The backend creates `Orientation` and `AdaptationHistory` when first used. Their headers are managed by the backend. Do not rename their columns.

## Staging acceptance
- Test one account per group, including first login and returning login.
- Confirm orientation is common to all three groups and the Mini Challenge does not create SkillEvidence or assessment scores.
- Confirm a student cannot read another student's growth report.
- Enter test-only Pre/Post quiz, Speaking and Writing assessments; verify the individual report.
- Verify teacher-only group analytics and CSV exports.
- Confirm TN1/TN2/DC permissions and existing 2.5.7 functions.
- Only move to formal use after the research team reviews assessment instruments, consent, sample allocation and the staging results.

## Rollback
If staging fails, restore the backed-up frontend and re-deploy the prior Apps Script deployment version. Do not delete new sheets or alter existing research records during rollback; preserve them for review.
