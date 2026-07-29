# Adaptive Learning & Student Success Platform

The Adaptive Learning Platform personalizes the educational experience for each student based on their learning style, pace, goals, and engagement patterns.

## Navigation

| View | Description |
|------|-------------|
| Dashboard | Aggregated view of goals, schedules, active challenges, quests, engagement, groups, certificates |
| Learning Goals | Create and track daily/weekly learning targets |
| Study Schedule | Plan weekly study sessions with time and subject allocation |
| Challenges | Join time-bound challenges with XP rewards |
| Quests | Complete multi-step quests for certificates and badges |
| Certificates | View and verify issued achievement certificates |
| Study Groups | Create, join, and participate in collaborative study groups |
| Peer Mentoring | Schedule and rate one-on-one mentoring sessions |
| Engagement Score | View calculated engagement, confidence, and readiness scores |
| Recommendations | Get AI-driven recommendations for difficulty, style, and pace |

## API Endpoints

All `/api/v1/adaptive-learning/*` endpoints require authentication.

### Learning Goals
- `GET /goals` — List goals
- `POST /goals` — Create goal
- `GET /goals/:id` — Get goal
- `PUT /goals/:id` — Update goal
- `DELETE /goals/:id` — Delete goal
- `POST /goals/:id/progress` — Track progress (auto-achieves when target met)

### Study Schedules
- `GET /schedules` — List active schedules
- `POST /schedules` — Create schedule
- `PUT /schedules/:id` — Update schedule
- `DELETE /schedules/:id` — Delete schedule

### XP Levels
- `GET /xp-levels` — List all levels
- `GET /xp-levels/for-xp?xp=N` — Find level for XP value

### Challenges
- `GET /challenges` — List active challenges (paginated)
- `POST /challenges` — Create challenge
- `POST /challenges/:id/join` — Join challenge
- `POST /challenges/:id/progress` — Update progress
- `GET /challenges/:id/leaderboard` — Get leaderboard

### Quests
- `GET /quests` — List quests with user progress
- `POST /quests` — Create quest
- `POST /quests/:id/start` — Start quest
- `POST /quests/:id/progress` — Update progress

### Certificates
- `GET /certificates` — List user certificates
- `POST /certificates` — Issue certificate
- `GET /certificates/verify/:hash` — Verify certificate by SHA-256 hash

### Study Groups
- `GET /groups` — List public groups (paginated)
- `POST /groups` — Create group (creator becomes moderator)
- `POST /groups/:id/join` — Join group
- `POST /groups/:id/leave` — Leave group
- `GET /groups/:id/members` — List members

### Group Discussions
- `GET /groups/:groupId/discussions` — List discussions
- `POST /groups/:groupId/discussions` — Create discussion
- `GET /discussions/:discussionId/messages` — List messages
- `POST /discussions/:discussionId/messages` — Post message

### Peer Mentoring
- `GET /mentor-sessions` — List sessions (as mentor and mentee)
- `POST /mentor-sessions` — Schedule session
- `POST /mentor-sessions/:id/complete` — Complete with notes
- `POST /mentor-sessions/:id/rate` — Rate session (1-5)

### Engagement & Recommendations
- `GET /engagement` — Get current engagement score
- `POST /engagement/calculate` — Recalculate engagement score
- `GET /recommendations` — Get adaptive recommendations
- `GET /dashboard` — Get aggregated student dashboard
