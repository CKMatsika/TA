# Adaptive Recommendations

The adaptive recommendation engine personalizes the learning experience based on student profile, engagement data, and topic mastery.

## Recommendation Dimensions

### Explanation Style
Derived from `LearnerProfile.explanationStyle`:
- `simple` — Plain language, basic vocabulary
- `step_by_step` — Sequential, procedural explanations
- `visual` — Diagram-heavy, visual aids
- `real_life` — Real-world examples and applications
- `zim_example` — Zimbabwe-specific context
- `formula_first` — Formula and notation first
- `story` — Narrative-based learning
- `practice_first` — Learning by doing
- `audio` — Verbal/audio explanations

### Learning Pace
Derived from `LearnerProfile.learningPace`:
- `slow` — Extended time, more repetition
- `moderate` — Standard pace
- `fast` — Accelerated progression
- `adaptive` — Adjusts automatically based on engagement

When `adaptive`, the pace is determined by engagement score:
- High engagement (>0.6) → `fast`
- Otherwise → `moderate`

### Difficulty Level
Determined by engagement score:
- Low engagement (<0.3) → `easy`
- Moderate engagement (0.3-0.7) → `moderate`
- High engagement (>0.7) → `hard`

## Weak & Strong Topics

The recommendation engine analyzes `weakTopics` and `strongTopics` from the engagement score to:
- Prioritize weak topics in study schedules
- Suggest revision plans for weak areas
- Reduce repetition for strong topics
- Recommend peer mentors strong in weak areas

## Integration Points

| System | How Recommendations Apply |
|--------|--------------------------|
| Study Schedule | Suggest subjects/topics needing focus |
| Content Generation | Adjust difficulty and explanation style |
| Quiz Engine | Calibrate question difficulty |
| Tutor AI | Adapt teaching style per session |
| Homework | Adjust problem complexity |
| Revision Planner | Prioritize weak topics |
