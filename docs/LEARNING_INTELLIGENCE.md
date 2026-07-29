# Learning Intelligence

The Learning Intelligence system provides comprehensive analytics, mastery tracking, risk detection, and actionable insights across students, parents, subject specialists, and administrators. It ingests fine-grained learning events, computes mastery scores with decay awareness, generates explainable recommendations, detects weak topics with cause classification, monitors educational risk signals, manages intervention plans, and produces periodic reports.

## Learning Events

Fine-grained event tracking for all student activities with idempotency, validation, and offline sync support.

| Feature | Description |
|---------|-------------|
| Event Types | STUDY_SESSION_STARTED, LESSON_STARTED, LESSON_COMPLETED, LESSON_ABANDONED, VIDEO_STARTED, VIDEO_COMPLETED, TRANSCRIPT_OPENED, SUMMARY_OPENED, MIND_MAP_OPENED, FLASHCARD_REVIEWED, FLASHCARD_MASTERED, QUIZ_STARTED, QUIZ_ANSWERED, QUIZ_COMPLETED, QUIZ_RETRIED, PRACTICE_STARTED, PRACTICE_COMPLETED, TUTOR_QUESTION_ASKED, TUTOR_HINT_REQUESTED, HOMEWORK_ATTEMPT_SUBMITTED, REVISION_TASK_STARTED, REVISION_TASK_COMPLETED, RECOMMENDATION_VIEWED, RECOMMENDATION_ACCEPTED, RECOMMENDATION_COMPLETED, RECOMMENDATION_DISMISSED, ACHIEVEMENT_UNLOCKED, INTERVENTION_TASK_STARTED, INTERVENTION_TASK_COMPLETED |
| Idempotency | Key-based deduplication prevents duplicate event recording |
| Metadata Validation | Only approved metadata keys (lessonTitle, quizScore, etc.) are accepted |
| Offline Sync | `isOfflineSync` flag for events recorded while offline |
| Batch Compatible | Single-event endpoint supports sequential batch recording |

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/learning-intelligence/events` | Record a learning event |
| GET | `/api/v1/learning-intelligence/events` | List events with filters (eventType, activityType, source, date range) |
| GET | `/api/v1/learning-intelligence/events/stats` | Get event count breakdown for a date range |

## Mastery Evidence & Decay

Assessment-based mastery scoring with weighted evidence, confidence calibration, and automatic decay detection.

| Feature | Description |
|---------|-------------|
| Evidence Types | official_assessment (1.0), practice (0.7), quiz (0.7), revision (0.5), ai_assisted (0.3), self_reported (0.2) |
| Scoring | Weighted average of all evidence scores per evidence type |
| Confidence | Sigmoid function based on evidence count: `1 / (1 + e^(-0.5 * (count - 4)))` |
| Mastery States | NOT_STARTED, INTRODUCED, DEVELOPING, APPROACHING_MASTERY, MASTERED, AT_RISK_OF_DECAY, NEEDS_RETEACHING, INSUFFICIENT_EVIDENCE |
| Decay Algorithm | Checks mastered/approaching objectives past review threshold (14 days mastered, 7 days approaching) — marks AT_RISK_OF_DECAY |
| Review Priority | HIGH (score < 0.6 or >21 days), MEDIUM (score < 0.8 or >14 days), LOW |
| Next Review | Calculated as `max(1, 14 * (1 - masteryScore) - daysOverdue)` days from now |

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/learning-intelligence/mastery/evidence` | Record mastery evidence for an objective |
| GET | `/api/v1/learning-intelligence/mastery` | Get all mastery snapshots for the student |
| GET | `/api/v1/learning-intelligence/mastery/:objectiveId` | Get mastery snapshot for a specific objective |
| POST | `/api/v1/learning-intelligence/mastery/calculate/:objectiveId` | Recalculate mastery for an objective |
| GET | `/api/v1/learning-intelligence/mastery/decay-due` | List objectives due for decay review |
| POST | `/api/v1/learning-intelligence/mastery/check-decay` | Run decay check for all students (admin) |

## Explainable Recommendations

Each recommendation includes a title, description, evidence summary with supporting data, expected outcome, alternative action, and estimated time commitment.

| Type | Use Case | Estimated Minutes |
|------|----------|------------------|
| REVIEW_FLASHCARDS | Decaying knowledge — quick spaced repetition to reinforce | 10 |
| STUDY_LESSON | Low mastery score (< 0.5) or NEEDS_RETEACHING state | 30 |
| PRACTICE_QUESTIONS | DEVELOPING state with score >= 0.5 — targeted practice | 15 |
| TUTOR_SESSION | Low engagement (< 0.3) — coaching session | 25 |
| REVISION_NOTES | Exam readiness below ON_TRACK — focused revision | 20 |

| Priority | Criteria |
|----------|----------|
| URGENT | Decaying + exam near, or exam readiness REVISION_REQUIRED |
| HIGH | Decaying, needs reteaching, low engagement, or exam readiness STARTING |
| MEDIUM | Developing with exam near, developing with score >= 0.5 |
| LOW | All other cases |

| Status | Description |
|--------|-------------|
| GENERATED | Newly created, not yet viewed |
| VIEWED | Student has seen the recommendation |
| ACCEPTED | Student accepted the recommendation |
| COMPLETED | Student completed the recommended action |
| DISMISSED | Student dismissed with optional reason |
| EXPIRED | Past the 7-21 day expiry window |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/recommendations` | List recommendations (filter by status, priority) |
| POST | `/api/v1/learning-intelligence/recommendations/generate` | Generate new recommendations from current state |
| PATCH | `/api/v1/learning-intelligence/recommendations/:id/status` | Update status with optional feedback (helpfulRating, dismissedReason) |

## Weak Topic Detection

Analyses mastery snapshots, quiz attempts, practice attempts, and learning events to classify weak topics with explainable causes.

| Cause | Detection Logic |
|-------|----------------|
| KNOWLEDGE_GAP | Quiz score < 70% or mastery score < 0.6 |
| PREREQUISITE_GAP | (Reserved — detected via dependency graph) |
| COMMON_MISCONCEPTION | Repeated hint requests (> 3) suggesting conceptual confusion |
| CARELESS_ERROR_PATTERN | (Reserved — detected via error pattern analysis) |
| READING_OR_LANGUAGE_DIFFICULTY | (Reserved) |
| LOW_ENGAGEMENT | DEVELOPING state with mastery < 0.4 and low activity |
| INSUFFICIENT_EVIDENCE | Fewer than 3 evidence points collected |
| POSSIBLE_CONTENT_PROBLEM | (Reserved — detected via cross-student analysis) |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/weak-topics` | Detect and list all weak topics with causes |
| GET | `/api/v1/learning-intelligence/weak-topics/:topicId` | Get detailed explanation for a weak topic |

## Educational Risk Signals

Proactive risk detection across multiple dimensions with severity levels and recommended actions.

| Risk Type | Detection | Levels |
|-----------|-----------|--------|
| MASTERY_DECAY | >= 1 objective AT_RISK_OF_DECAY | LOW (1), MODERATE (2), HIGH (>=3) |
| FALLING_BEHIND_PLAN | Goal progress < 70% of expected pace | MODERATE, HIGH |
| LOW_STUDY_CONSISTENCY | Streak < 3 days or sessions < 5 | MODERATE, HIGH |
| ENGAGEMENT_DECLINE | Recent event count < 50% of prior period | MODERATE, HIGH |
| PROLONGED_INACTIVITY | No activity for >= 3 days | MODERATE (3-6 days), HIGH (>=7 days) |

| Level | Label |
|-------|-------|
| INFORMATIONAL | Monitored, no action needed |
| LOW / MODERATE | At risk — observation recommended |
| HIGH | Critical — immediate intervention advised |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/risks` | List risk signals (filter by resolved status) |
| POST | `/api/v1/learning-intelligence/risks/calculate` | Calculate and persist new risk signals |
| POST | `/api/v1/learning-intelligence/risks/:id/resolve` | Resolve a risk signal with reason |

## Intervention Plans

Structured intervention lifecycle with task tracking, parent approval workflow, and periodic reviews.

| Field | Description |
|-------|-------------|
| Plan Types | WEAK_TOPIC_RECOVERY, PREREQUISITE_RECOVERY, MISSED_LEARNING_CATCH_UP, EXAM_PREPARATION, MASTERY_MAINTENANCE, LOW_ENGAGEMENT_RECOVERY, HOLIDAY_REVISION, CONFIDENCE_REBUILDING, READING_SUPPORT, AI_DEPENDENCY_REDUCTION |
| Status Lifecycle | PROPOSED → AWAITING_PARENT_APPROVAL → ACTIVE → COMPLETED (or PAUSED, DISMISSED, EXPIRED) |
| Parent Approval | `parentApprovalStatus` field: APPROVED, DECLINED with `parentDeclinedReason` |
| Task Types | lesson, quiz, practice, flashcard_review, tutor_session, revision |
| Task Status | PENDING → IN_PROGRESS → COMPLETED (or SKIPPED, EXPIRED) |
| Progress | Auto-calculated from completed/total tasks |
| Reviews | InterventionReview entries with progress, notes, adjustments, next review date |
| Adjustment History | Time adjustments tracked with before/after values |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/interventions` | List intervention plans (filter by status) |
| GET | `/api/v1/learning-intelligence/interventions/:id` | Get intervention plan with tasks and reviews |
| POST | `/api/v1/learning-intelligence/interventions` | Create intervention plan with optional tasks |
| PATCH | `/api/v1/learning-intelligence/interventions/:id/status` | Update plan status (including parent approval) |
| POST | `/api/v1/learning-intelligence/interventions/:id/tasks` | Add a task to an intervention plan |
| PATCH | `/api/v1/learning-intelligence/interventions/tasks/:taskId/status` | Update task status with completion evidence |
| POST | `/api/v1/learning-intelligence/interventions/:id/review` | Record a plan review |
| PATCH | `/api/v1/learning-intelligence/interventions/:id/adjust-time` | Adjust estimated daily minutes |

## Student Learning Insights

Weekly snapshot of student progress with next best action.

| Component | Description |
|-----------|-------------|
| Weekly Progress | Event count, total time spent, subjects studied, event type breakdown |
| Improved Topics | Objectives where mastery score increased since last snapshot |
| Current Strengths | Top 5 mastered objectives by score |
| Priority Areas | Bottom 3 objectives by score (AT_RISK_OF_DECAY, NEEDS_RETEACHING, DEVELOPING) |
| Revision Due | Count of objectives past their next review date |
| Study Consistency | Normalized streak count (capped at 30 days) |
| Next Best Action | HIGH priority recommendation > MEDIUM priority > active risk signal > continue learning |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/insights` | Get latest insight snapshot |
| GET | `/api/v1/learning-intelligence/insights/history` | List insight history (default 10, limit param) |
| POST | `/api/v1/learning-intelligence/insights/generate` | Generate a new weekly insight snapshot |

## Parent Reports

Periodic report generation for parents with strengths, support priorities, and actionable next steps.

| Report Type | Description |
|-------------|-------------|
| WEEKLY_SUMMARY | 7-day activity overview with events, time spent, completion rates |
| MONTHLY_PROGRESS | Extended monthly view with trend comparison |
| SUBJECT_PROGRESS | Per-subject mastery breakdown |
| REVISION_PROGRESS | Revision plan and exam readiness status |
| EXAM_READINESS | Exam readiness assessment with weak topic analysis |
| ACHIEVEMENT_REPORT | Badges, certificates, and achievements earned |
| INTERVENTION_HISTORY | Active and completed intervention plans |

| Section | Content |
|---------|---------|
| Period Summary | Total events, time spent (minutes), events by subject, lessons completed, completion rate, streak days |
| Strengths | Top 5 mastered objectives with scores and last demonstrated dates |
| Support Priorities | Bottom 5 weak topics with state, score, and evidence count |
| Active Interventions | Intervention plans needing review or action |
| Recent Achievements | Up to 5 recent achievements with badges |
| Recommendations | Up to 5 generated recommendations |
| Parent Actions | Auto-generated action items (review plans, encourage topics, celebrate streaks) |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/parent-reports/:studentId` | List parent reports for a student |
| POST | `/api/v1/learning-intelligence/parent-reports/:studentId/generate` | Generate a new parent report (reportType, periodStart, periodEnd) |
| GET | `/api/v1/learning-intelligence/parent-reports/detail/:reportId` | Get full report detail |
| POST | `/api/v1/learning-intelligence/parent-reports/:reportId/regenerate` | Regenerate an existing report |

## Subject Specialist Insights

Aggregate analytics for subject specialists showing cohort-level mastery, engagement patterns, and content problem detection.

| Insight | Description |
|---------|-------------|
| Cohort Size | Number of enrolled students for the subject |
| Objective Mastery | Per-objective mastery rate, sorted lowest first (top 10) |
| Overall Mastery Rate | Ratio of mastered objectives across all students |
| Engagement | Total events, event type breakdown, lesson abandonment rate |
| Assessment | Total quiz attempts, unusual failure rate (< 40% scores) |
| Content Problems | Auto-detected issues: high abandonment (> 30%), high hint usage (> 40%), unusual failure rates (> 30% of cohort) |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/specialist-insights` | Get insights for all assigned subjects |
| GET | `/api/v1/learning-intelligence/specialist-insights/subject/:subjectId` | Get insights for a specific subject |
| GET | `/api/v1/learning-intelligence/specialist-insights/objective/:objectiveId` | Get mastery distribution for a specific objective |

## Admin Learning Outcomes

Dimension-filtered metrics and cohort aggregation for platform administrators.

| Metric | Description |
|--------|-------------|
| active_learners | Total active students matching filters |
| retained_learners | Students with events in the period |
| retention_rate | retained_learners / active_learners |
| avg_study_duration_seconds | Average study time per student |
| lesson_completion_rate | Completed / (started + completed + quiz_passed) events |
| mastery_rate | MASTERED / total snapshots |
| developing_rate | DEVELOPING / total snapshots |
| at_risk_rate | AT_RISK_OF_DECAY / total snapshots |
| recommendation_acceptance_rate | ACCEPTED or COMPLETED / total recommendations |
| intervention_completion_rate | COMPLETED / total interventions |

| Dimension | Description |
|-----------|-------------|
| curriculum | Group by curriculum framework |
| programme | Group by academic programme |
| level | Group by academic level |
| subject | Group by enrolled subject |
| province | Group by geographic province |
| school | Group by school |

Data is suppressed for cohorts with fewer than 5 students.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/admin/metrics` | Compute metrics with dimension filters (admin) |
| GET | `/api/v1/learning-intelligence/admin/cohorts` | Get cohort metrics by dimension/value (admin) |
| POST | `/api/v1/learning-intelligence/admin/aggregate` | Compute aggregation across all cohorts (admin) |

## Notification Preferences

Per-user notification category and channel controls with quiet hours support.

| Category | Description |
|----------|-------------|
| risk_alert | Educational risk signal notifications |
| report_ready | Parent report generation complete |
| recommendation | New explainable recommendation |
| intervention_update | Intervention plan status changes |
| achievement | Achievement unlocked |
| admin_alert | Admin-level system alerts |

| Channel | Description |
|---------|-------------|
| in_app | In-app notification displayed in the UI |
| email | Email delivery via ReportDelivery |
| sms | (Reserved for future use) |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/notification-preferences` | Get all notification preferences |
| PUT | `/api/v1/learning-intelligence/notification-preferences/:category/:channel` | Update preference (isEnabled, quietHoursStart, quietHoursEnd) |
| GET | `/api/v1/learning-intelligence/notifications` | List learning intelligence notifications |

## Background Jobs

Monitoring and lifecycle management for asynchronous analytics jobs.

| Status | Description |
|--------|-------------|
| PENDING | Job created, awaiting execution |
| RUNNING | Job in progress |
| COMPLETED | Job finished successfully |
| FAILED | Job failed with error message |
| RETRYING | Job scheduled for retry |

| Feature | Description |
|---------|-------------|
| Max Retries | 3 retry attempts per job |
| Error Tracking | Error message stored on failure |
| Scheduled Execution | Jobs have scheduledAt timestamp for time-based execution |
| Progress Tracking | processedItems, failedItems, totalItems counters |

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/learning-intelligence/jobs/pending` | List pending/retrying jobs (admin) |
| GET | `/api/v1/learning-intelligence/jobs/failed` | List failed jobs (admin) |
| POST | `/api/v1/learning-intelligence/jobs/:id/retry` | Retry a failed job (admin) |
