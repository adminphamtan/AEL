# Test report – AEL Research 2.5.2

- `tests/t1.cjs`: 44 platform tests passed.
- `tests/ael25.cjs`: 15 AEL 2.5 tests passed, including 2 Canva + Drive attach tests.
- Apps Script backend syntax: passed with Node syntax checker after copying `.gs` to `.js`.
- Teacher dashboard inline JavaScript syntax: passed.
- Browser end-to-end against live Canva/D-ID/Google Drive accounts: not run.

The Canva/D-ID generation step is a manual third-party app workflow, so test coverage verifies the AEL script handoff and MP4 attachment endpoint, not the external service's account quota, generation success, or availability.
