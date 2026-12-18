# Changelog AEL 2.7.2

## Added
- Separate parent consent and student assent fields, timestamps and form-reference fields.
- Staff workflow to verify/revoke each consent independently.
- Backend gate requires both independent confirmations for student login and PIN issuance.
- Student export now reports parent consent and student assent separately.

## Security hardening
- Removed `TEACHER_KEY` fallback for admin authentication; only `ADMIN_KEY` is accepted as the admin secret.
- Staff/admin and student bearer tokens moved from persistent `localStorage` to tab-scoped `sessionStorage`.
- Staff/admin token lifetime reduced to four hours; server-side epoch revocation retained.
- `REQUIRE_ROSTER=0` can no longer bypass the dual-consent gate.

## Preserved
- `confidence-shadow-1.0`, TN1/TN2/DC grouping, adaptive logic and existing learning flows.
- Legacy consent columns retained for traceability but are not accepted as proof of either new consent.

## Known limitations
- Teacher password hashing remains SHA-256 + salt and blocks production release.
- `sessionStorage` does not mitigate same-origin XSS.
- No live Apps Script, Sheets, Cloudflare, load, backup/restore or browser E2E test was run.
