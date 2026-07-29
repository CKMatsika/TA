# Gamification System

XP levels, challenges, and quests form a layered gamification system designed to motivate students through achievement milestones and social competition.

## XP Level System

| Level | Title | XP Range |
|-------|-------|----------|
| 1 | Beginner | 0 - 99 |
| 2 | Scholar | 100 - 499 |
| 3 | Master | 500 - 1,999 |
| 4 | Genius | 2,000 - 9,999 |

Levels are configured in the `XPLevel` table and can be customized per curriculum.

## Challenges

Challenges are time-bound competitions with criteria-based completion:

| Type | Duration | Example |
|------|----------|---------|
| daily | 24 hours | "Complete 3 lessons today" |
| weekly | 7 days | "Pass 5 quizzes this week" |
| monthly | 30 days | "Maintain a 30-day streak" |
| holiday | Custom | "Holiday revision marathon" |
| subject | Custom | "Master all Algebra topics" |
| invite | Custom | "Invite-friend challenge" |

Each challenge stores:
- `criteriaType` — What to measure (lessons, quizzes, streak, XP, flashcards, revision minutes)
- `criteriaValue` — Target threshold
- `xpReward` — XP awarded on completion
- `badgeId` — Optional badge for completion

### Leaderboard
Participation is tracked per student-progress with a leaderboard sorted by progress descending (top 50).

## Quests

Quests are multi-step achievement paths that guide students through learning journeys:

| Type | Description |
|------|-------------|
| learning_path | Sequential lesson completion |
| subject_mastery | Complete all topics in a subject |
| revision | Complete revision plan |
| streak | Maintain a daily streak |
| exploration | Try different learning modes |

Quests support:
- Requirements stored as JSON array
- Optional certificate template for completion
- Badge reward support
- Sortable ordering for quest trees
- Progress tracking (0.0 - 1.0)

## Certificate System

Certificates are issued for completed quests and milestones:
- SHA-256 hash for tamper-proof verification
- QR data field for scannable verification URLs
- Configurable issuer name and template
- Verification endpoint: `GET /certificates/verify/:hash`
