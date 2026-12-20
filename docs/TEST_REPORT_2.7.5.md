# AEL 2.7.5 – Test report (local mock/static)

Date: 2026-12-20

| Check | Result | Scope |
|---|---:|---|
| Existing 2.7.3 teacher content workflow | 8/8 | Local Apps Script mock |
| New Content Studio workflow | 14/14 | Local Apps Script mock |
| Existing 2.7.x multi-teacher/security regression | 39/39 | Local Apps Script mock (`tests/ael27.cjs`) |
| Backend JavaScript syntax | PASS | Node syntax parser |
| `staff.html` inline JavaScript | PASS | Node syntax parser |
| `materials.html` inline JavaScript | PASS | Node syntax parser |
| `index.html` inline JavaScript | PASS | Node syntax parser |

New workflow assertions cover parser preview, draft save, retrieval, update/version increment, legacy snapshot migration, history, restore-as-new-draft, self-review, publication confirmation gate, class/group publication, student roster authentication, class material catalog, opening the published version, revocation and post-revocation access denial.

## Legacy test scripts requiring review
Some older test scripts (`ael26.cjs`, `ael258.cjs`, `interactive.cjs`, `dialogue.cjs`) did not pass when run against the 2.7.5 backend; they rely on older fixture/API assumptions and were not counted as passed. Their failures need triage before a full historical regression sign-off.

## Not tested
- Real Google Apps Script runtime and Google Sheets behavior.
- Cloudflare deployment, CORS, routing, caching and service worker behavior.
- Real teacher/student account flows, concurrent requests, mobile/desktop rendering.
- Security penetration/XSS/session review and load tests.
- Actual content quality or research efficacy.

**Conclusion:** selected local mock/static checks pass; full historical regression and staging deployment validation are still required. This is not production sign-off.
