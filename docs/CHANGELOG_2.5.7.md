# Changelog AEL 2.5.7

## Added
- Interactive Learning Experience page and navigation.
- Six interaction types: Drag & Drop, Sentence Builder, Reading Mission, Listening Challenge, Dialogue Choice, Picture & Context.
- Three supplementary modes: diagnostic, practice, progress.
- Backend actions: `interactiveNext`, `interactiveAnswer`, `interactiveFinish`.
- Server-side answer checking, maximum two attempts per item, hints and feedback.
- Five Sheets: InteractiveItems, InteractiveAttempts, SkillEvidence, InteractiveSessions, AdaptiveQueue.
- TN1 evidence-aware prioritization; TN2 fixed rotation using the same practice bank.
- Export support for the five new sheets through the existing teacher export action.

## Preserved
- AEL 2.5.6 placement, tests, Writing/Speaking workflows, Word-to-Dialogue, AI Coach and teacher oversight.
- Algorithm A remains operational; algorithm B remains shadow.
- No multi-teacher permissions in 2.5.7.

## Research caution
- Diagnostic and progress forms are supplemental and have not been psychometrically equated.
- Browser speech synthesis and emoji picture context are prototype implementations.
- Seed questions require teacher review before formal use.
