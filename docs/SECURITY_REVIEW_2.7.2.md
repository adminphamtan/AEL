# AEL 2.7.2 – Security Review

## Implemented in source
- Admin secret lookup uses `ADMIN_KEY` only; `TEACHER_KEY` fallback removed.
- Teacher/admin bearer tokens expire after four hours.
- Staff page and student frontend store bearer tokens in `sessionStorage`, not persistent `localStorage`.
- Server-side session epoch checks and revocation retained.
- Parent consent and student assent stored separately with separate dates and form references.
- `gate()` always requires both new consent fields; legacy consent is ignored.
- PIN issuance always requires both consent fields, including when `REQUIRE_ROSTER=0` is present.
- Student import no longer turns a single legacy consent column into an active consent.

## Production blockers
1. Teacher password storage remains SHA-256 + salt. This is not a password-specific KDF. Use a vetted identity provider or reviewed password KDF with measured Apps Script latency before production.
2. `sessionStorage` remains accessible to same-origin JavaScript. A full XSS/DOM/dependency review and suitable browser security policy are still required.
3. Consent verification is recorded by the teacher using a form reference. School procedures must define who verifies original forms, how assent is obtained in age-appropriate language, and how withdrawal is handled. Do not store names or personal details in form-reference fields.
4. Legacy `Students.consent` values do not satisfy the new gate. Each parent consent and student assent must be verified separately; no automatic migration.
5. No real Apps Script/Sheets/Cloudflare deployment, concurrent-user load test, browser E2E, or backup/restore test has been run.
6. Before under-18 student data is processed by any external AI provider, review provider terms, data processing, retention, safety, school approval, parent permission and student assent.

## Required staging acceptance tests
- Missing parent consent blocks PIN issuance and login.
- Missing student assent blocks PIN issuance and login.
- Legacy combined consent does not activate a student.
- `REQUIRE_ROSTER=0` does not bypass consent.
- Revoking either consent blocks future login and excludes the student from the research set.
- Teacher A cannot read/change Teacher B's classes/students.
- Password reset/change, disable and logout invalidate old tokens.
- Existing TN1/TN2/DC assignments, research algorithm and historical rows remain unchanged after a backed-up migration.
- Demonstrate backup restoration and concurrent use with representative staging data.
