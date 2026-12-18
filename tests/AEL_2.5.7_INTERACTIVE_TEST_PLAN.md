# AEL 2.5.7 Interactive – Staging Test Plan

Use a separate test spreadsheet and TN1/TN2 test accounts. Do not use live student records for first test.

1. Sign in with a TN1 test account that has completed placement. Open `interactive.html?mode=diagnostic`. Confirm six items appear in fixed D01–D06 order.
2. Repeat with a TN2 test account. Confirm the same six item IDs and order are returned.
3. Complete each interaction type: drag_drop, sentence_builder, reading_mission, listening_challenge, dialogue_choice, picture_context.
4. Confirm answer keys are absent from `interactiveNext` network response.
5. Submit a wrong answer once. Confirm no answer key is revealed and one retry remains.
6. Submit a second wrong answer. Confirm the item completes and the solution/feedback is returned.
7. Submit a correct answer on first attempt. Confirm the item completes.
8. Finish the session. Confirm one `InteractiveSessions` row and final-attempt evidence rows are recorded.
9. Open `SkillEvidence`; confirm skill evidence is separated for l/r/s/w.
10. Start practice with TN1. Confirm `AdaptiveQueue` records focus and rationale. When evidence is insufficient, confirm the reason says exploratory rather than claiming weakness.
11. Start practice with TN2. Confirm the sequence follows fixed rotation and no `AdaptiveQueue` recommendation is created.
12. Try `interactiveNext` with DC account; confirm access is denied.
13. Try an expired/foreign session token; confirm server rejects it.
14. Check that the official pre/post quiz flow and all existing 2.5.6 functions still work.
15. Test on desktop and mobile Chrome/Edge. Record browser, date, outcome, errors and screenshots.

Acceptance requires all checks to pass and content to be reviewed by the teacher. These tests are not evidence of psychometric validity.
