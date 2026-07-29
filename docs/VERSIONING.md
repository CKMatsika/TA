# Version Control

Every content item in the Content Studio supports full version history with comparison, rollback, and audit trails.

## Version History

Each `CurriculumLesson` has an associated `CurriculumLessonVersion` record created on every save:

- Auto-saves before edits create a snapshot of the previous state
- Manual saves create explicit version entries
- Version numbers increment automatically

## Stored Data

Each version stores:

| Field | Description |
|-------|-------------|
| version | Sequential version number |
| contentJson | Full lesson content at that point |
| plainText | Plain text extract |
| title | Lesson title |
| changedById | Who made the change |
| changeNote | Why the change was made |
| createdAt | When the version was created |

## Comparison

Versions can be compared by fetching two version records and diffing their contentJson fields.

## Rollback

Rolling back to a previous version:

1. Current state is saved as a new version (auto-snapshot)
2. Target version's data is restored to the lesson
3. A new version with `changeNote: "Rollback to v{N}"` is created
4. The rollback is recorded in the audit trail

## Audit Trail

Every content action is recorded in `ContentAuditEvent`:

- `create` — Lesson created
- `edit` — Lesson edited (with changed fields)
- `submit` — Submitted for review
- `review` — Review added (with decision)
- `rollback` — Version rollback (with from/to versions)
- `publish` — Published
- `archive` — Archived

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /api/v1/content-studio/lessons/:id/versions | List all versions |
| POST | /api/v1/content-studio/lessons/:id/rollback/:version | Rollback to version |
| GET | /api/v1/content-studio/audit | View audit trail |
