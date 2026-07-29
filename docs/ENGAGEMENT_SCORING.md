# Engagement Scoring

The engagement scoring system quantifies student motivation, confidence, and readiness using activity data from all Phase 10 features.

## Scoring Formula

| Component | Weight | Data Source |
|-----------|--------|-------------|
| Goal Achievement | 25% | Ratio of achieved goals to total goals |
| Challenge Participation | 20% | Ratio of completed challenges to joined challenges |
| Quest Progress | 20% | Ratio of completed quests to started quests |
| Schedule Consistency | 15% | Number of active schedules (max 7 = 1.0) |
| Social Activity | 20% | Study group memberships + mentor sessions (capped at 10) |

## Scores

### Engagement Score
Weighted combination of all five components (0.0 - 1.0).

### Confidence Score
Weighted combination of goal, challenge, quest, and social components (0.0 - 1.0).

### Readiness Score
Simple average of engagement and confidence scores (0.0 - 1.0).

### Motivation Indicator
| Range | Label |
|-------|-------|
| >= 0.7 | highly_motivated |
| >= 0.5 | motivated |
| >= 0.3 | neutral |
| < 0.3 | low |

## Weak & Strong Topics

The engagement score record also tracks `weakTopics` and `strongTopics` as JSON arrays, allowing the recommendation engine to adjust difficulty and content focus per subject.

## Knowledge Graph

The `knowledgeGraph` field stores a JSON representation of completed, current, and locked topics with dependency relationships, enabling prerequisite-based recommendations.
