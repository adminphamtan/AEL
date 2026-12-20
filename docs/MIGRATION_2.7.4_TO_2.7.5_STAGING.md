# Migration 2.7.4 → 2.7.5 (staging only)

1. Clone the 2.7.4 staging spreadsheet and Cloudflare project; retain untouched backups.
2. Replace backend code only in the clone and deploy as a new Apps Script version.
3. Existing `Classes` sheet receives an additive `grade` header/column if missing. Existing `year` remains unchanged.
4. `ContentVersions` and `ContentPublications` are created lazily by content endpoints. Existing `ContentSubmissions` rows are retained; older submissions may not have a version snapshot until edited in 2.7.5.
5. Existing classes with no grade show `–`; do not infer grade from class names. Teacher/admin must set grade only when verified.
6. Verify publication scoping, version history, revoke behavior and no access after revoke.
7. Do not migrate production or real research data until the school/research lead approves the test evidence and data safeguards.
