# AEL 2.7.2 – Staging deployment guide

**This guide is for isolated staging only. Do not deploy this candidate to the production workbook or use it to collect real student data.**

1. Keep the current production AEL 2.6.0 and its workbook untouched.
2. Create a separate copy of the clean AEL 2.7.2 workbook and a separate Apps Script project bound to that staging workbook.
3. In Script Properties, set a unique `ADMIN_KEY`. Do not use `TEACHER_KEY` as an alternative. Keep any AI keys out of the repository and workbook.
4. Keep roster/consent enforcement enabled. In this version `REQUIRE_ROSTER=0` does not bypass the gate.
5. Set `frontend/js/config.js` to the staging Apps Script `/exec` URL. Do not reuse a production URL.
6. Deploy the backend as a staging web app and publish frontend to a staging Pages project/domain.
7. Test with synthetic accounts only: one admin, two teachers, and test students with (a) neither consent, (b) parent only, (c) student only, and (d) both. Confirm only case (d) can receive a PIN and log in.
8. Test revocation of either consent, teacher scope isolation, password reset, account disable, logout, and token expiry.
9. Run backup and restore rehearsal. Keep mapping between identity and research code outside the workbook under school control.
10. Record browser, Apps Script and Sheets test evidence before any go-live decision.

## Do not proceed to real data until
- Password storage has been migrated to a vetted identity provider or reviewed password-specific KDF and performance-tested.
- XSS/DOM/dependency review and browser security policy are complete.
- Consent process, parent permission, student assent, withdrawal, school approval and privacy/data retention are approved.
- Live integration, load, backup/restore and end-to-end tests pass.
- External AI provider use with minors is separately reviewed and approved; otherwise keep external AI disabled.
