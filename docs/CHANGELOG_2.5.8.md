# Changelog AEL 2.5.8

## Added
- Onboarding flow after login: Welcome, Discover AEL, Learning Journey, Mini Challenge.
- Shared onboarding for TN1, TN2 and ĐC.
- Mini Challenge is explicitly a neutral UI demonstration; it does not affect skill evidence, placement, recommendation or outcome measures.
- Server-side onboarding progress validation and Orientation log.
- Individual Learning Growth Report based on official assessment rounds.
- Research Growth Analytics with paired pre/post counts by skill and group.
- AdaptationHistory log for interactive selection decisions and TN1 core practice recommendations.
- Teacher dashboard tab for descriptive group growth and CSV export of the two new sheets.

## Preserved
- Existing 2.5.7 backend and frontend workflows.
- Six interactive activity types and three modes.
- Baseline algorithm A remains operational; candidate B remains shadow.
- TN1 adaptive interactive selection and TN2 fixed rotation.
- Existing teacher scoring, Writing/Speaking, Word-to-Dialogue, AI Coach and data export workflows.
- Existing live spreadsheet data and Script Properties are not overwritten by the release.

## Research cautions
- Group summaries are descriptive, not inferential statistics.
- Pre/Post comparability and reliability have not been established by this software build.
- Do not use practice scores or Mini Challenge responses as official outcome measures.
- No live deployment or browser E2E validation has been performed.
