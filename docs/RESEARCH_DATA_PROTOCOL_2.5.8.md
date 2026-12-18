# Research data protocol – AEL 2.5.8 additions

## 1. Individual progress
For student `i` and assessment domain `k`:
`Growth(i,k) = Post(i,k) - Pre(i,k)`.
The system displays a change only when both values exist. Missing data remain missing; they are not imputed as zero.

## 2. Domains and sources
- Objective quiz domains: Vocabulary (V), Grammar (G), Listening (L), Reading (R), according to the existing assessment event record.
- Speaking (S): teacher rubric score, four criteria, each 0–5, converted to 0–100.
- Writing (W): teacher rubric score, four criteria, each 0–5, converted to 0–100.
- When multiple rater records exist in a round, the report currently displays their arithmetic mean. The research protocol should separately define rater training, independent scoring and adjudication.

## 3. Group summaries
For each group and domain, the dashboard reports:
- number registered;
- number with at least one paired Pre/Post domain;
- Pre mean and Post mean among students with the corresponding score;
- mean paired change and its paired sample size `n`.

The paired `n` can differ across domains. Do not compare group means without examining baseline differences, missingness, allocation, class effects and test comparability. The dashboard does not run ANCOVA, mixed-effects models, effect-size estimates or significance tests.

## 4. Onboarding
All groups receive the same Welcome, Discover AEL, Learning Journey and neutral Mini Challenge.
The Mini Challenge is a user-interface demonstration only: no answer is stored, no ability score is calculated and no SkillEvidence is updated. It must not be counted as an intervention learning dose or as an outcome measure.

## 5. Adaptation log
`AdaptationHistory` records why a learning activity was selected. It is process evidence, not proof that the recommendation was correct or effective. TN2 records the fixed-sequence rationale; this does not make TN2 an adaptive condition.

## 6. Interpretation
A student's positive change is a within-student description. Evidence about whether adaptive learning outperforms fixed progression or usual learning requires a valid between-group analysis that accounts for baseline performance and the actual allocation design. No efficacy claim is justified from a single student's growth or descriptive group averages alone.
