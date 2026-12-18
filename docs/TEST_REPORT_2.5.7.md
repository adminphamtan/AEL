# Test report – AEL 2.5.7 (build validation)

## Passed
- `node tests/t1.cjs backend/Code.gs`: 79 legacy/core regression checks passed after updating the expected version label to `ael-2.5.7`.
- `node tests/ael25.cjs backend/Code.gs`: 17 AEL 2.5 workflow checks passed.
- `node tests/dialogue.cjs backend/Code.gs`: 7 Word-to-Dialogue checks passed.
- `node tests/interactive.cjs backend/Code.gs`: interactive mock integration passed, covering diagnostic forms shared by TN1/TN2, server-side answer-key protection, retry flow, skill evidence, TN1 adaptive selection, TN2 fixed selection, DC restriction and session ownership.
- Node syntax checks passed for Apps Script backend, frontend JavaScript and inline scripts in HTML pages.
- Workbook reopened successfully; five new sheet headers were checked.
- Release ZIP integrity check passed.

## Not run / not verified
- `e3.cjs` and `e2e2.cjs` browser tests require Playwright, which was not installed in this build environment.
- No live deployment to Google Apps Script, Google Sheets, Cloudflare Pages or real browsers.
- No multi-device accessibility/usability verification.
- SpeechSynthesis playback quality and actual image-based learning assets have not been validated.
- Content validity, item difficulty calibration, reliability, or equivalence of diagnostic/progress forms have not been established.

## Release status
The package is integrated and mock-tested, but is **staging-ready, not production-approved**. Complete the staging checklist with test accounts, review all seed content and verify actual API/Cloudflare deployment before any formal experiment.
