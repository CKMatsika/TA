# Learner Profile

The `LearnerProfile` model stores adaptive learning preferences and cumulative statistics per student.

## Fields

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| learningStyle | String? | — | Visual, auditory, reading/writing, kinesthetic |
| explanationStyle | String? | "simple" | Preferred explanation approach (see Adaptive Recommendations) |
| learningPace | String? | "adaptive" | Learning speed preference |
| difficultyPreference | String? | — | Easy, moderate, hard |
| dailyGoalMinutes | Int? | — | Daily study time target |
| weeklyGoalLessons | Int? | 5 | Weekly lesson completion target |
| totalStudyTime | Int | 0 | Cumulative minutes studied |
| lessonsCompleted | Int | 0 | Total lessons completed |
| lessonsMastered | Int | 0 | Total lessons mastered |
| currentStreak | Int | 0 | Consecutive active days |
| longestStreak | Int | 0 | Best streak record |
| consistencyScore | Float | 0 | 0.0-1.0 consistency metric |
| lastActivityAt | DateTime? | — | Last recorded activity |
| preferredStudyTime | String? | "morning" | Morning, afternoon, evening, night |
| subjectMastery | SubjectMastery[] | — | Per-subject mastery tracking |
| topicMastery | TopicMastery[] | — | Per-topic mastery tracking |

## Explanation Style Evidence

The `ExplanationStyleEvent` model logs every style change, recommendation, or selection with:
- `style` — The style used
- `source` — How it was set (student_choice, ai_recommended, parent_set, auto_detected)
- `context` — Subject/topic at time of selection
- `engagementScore` — How well the student engaged with that style

## Tutor Mode Tracking

The `TutorModeEvent` model records which tutor modes students use:
- Modes: lesson, notebook, homework, revision, remediation
- Per-session rating for feedback loop
- Source of the mode interaction

## Usage

Profiles are automatically created when a student is registered. The adaptive recommendation engine reads these fields to personalize content delivery, as documented in [Adaptive Recommendations](ADAPTIVE_RECOMMENDATIONS.md).
