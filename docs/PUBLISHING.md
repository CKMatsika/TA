# Publishing

Content publishing supports immediate release, scheduled publishing, and staged rollouts.

## Rollout Scopes

| Scope | Description |
|-------|-------------|
| IMMEDIATE | Published instantly to all users |
| SCHEDULED | Published at a specific date/time |
| PILOT_SCHOOLS | Released to specified pilot schools first |
| PILOT_PROVINCES | Released to specified provinces first |
| NATIONAL | Full national release |

## Publishing Queue

- Lessons are added to the publishing queue before publication
- Queue items track status: `pending`, `publishing`, `published`, `failed`, `rolled_back`
- Scheduled items are processed by their `scheduledAt` timestamp

## Pilot Programs

Pilot programs allow controlled rollout:

- Target specific schools or provinces
- Multiple pilot programs can run simultaneously
- Pilot scope is configurable per program

## Rollback

Published content can be rolled back:

- Creates a new version preserving the current state
- Restores the previous version's content
- Full audit trail of all rollback actions

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/v1/content-studio/publishing-queue | Add to queue |
| GET | /api/v1/content-studio/publishing-queue | List queue |
| POST | /api/v1/content-studio/lessons/:id/publish | Publish immediately |
| POST | /api/v1/content-studio/pilot-programs | Create pilot |
| GET | /api/v1/content-studio/pilot-programs | List pilots |
