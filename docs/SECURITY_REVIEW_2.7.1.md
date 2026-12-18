# AEL 2.7.1 – Security review and release gate

## Implemented in this candidate
- Server-checked session epoch for teacher/admin bearer tokens.
- Server-side logout revokes the current account's active tokens by advancing epoch.
- Password reset/change and account disable/enable advance epoch.
- Staff page validates a saved token on startup.
- Existing class ownership checks remain in place.

## Release blockers
1. Password storage is still SHA-256 + salt. This is not a password-specific KDF. Do not expose teacher accounts to production until authentication is moved to a vetted identity provider or a properly reviewed password KDF with measured Apps Script latency.
2. `TEACHER_KEY` remains an admin fallback when `ADMIN_KEY` is absent. Set a unique `ADMIN_KEY` in Script Properties and plan removal of the legacy fallback before go-live.
3. Parent consent and student assent remain represented by the legacy combined consent field. A future migration must capture them separately and must not infer consent from missing data.
4. Staff bearer token remains in localStorage. Review XSS surfaces and deploy an appropriate browser security policy before production.
5. No real Apps Script/Sheets/Cloudflare deployment, concurrent-user load test, or Playwright E2E run was possible in this environment.

## Acceptance tests still required on staging
- Teacher A cannot read or change Teacher B's classes/students.
- Password reset/change, disable, and logout invalidate old tokens immediately.
- Student login, learning, interactive tasks, and research group assignment remain unchanged.
- TN1/TN2/DC and all existing student/event rows are unchanged after migration.
- Restore from backup is demonstrated.
