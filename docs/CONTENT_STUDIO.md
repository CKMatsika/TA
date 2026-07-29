# Content Studio

The Content Studio is a professional workspace for Subject Specialists to create, review, and publish curriculum-aligned educational content.

## Navigation

| View | Description |
|------|-------------|
| Dashboard | Overview stats: drafts, pending review, approved, published, archived |
| My Drafts | Lessons in DRAFT status owned by the current user |
| Pending Review | Lessons awaiting review (IN_REVIEW) |
| Returned Drafts | Lessons returned for changes (CHANGES_REQUESTED) |
| Approved Content | Lessons with APPROVED status |
| Published Content | PUBLISHED lessons |
| Archived Content | ARCHIVED lessons |
| Curriculum Library | Browse curriculum authorities, frameworks, programmes, levels, subjects |
| Source Library | Uploaded reference materials (PDFs, textbooks, syllabuses) |
| Media Library | Images, videos, audio, diagrams, infographics |
| AI Copilot | Generate 24 content types via AI |
| Templates | Reusable lesson templates |
| Recent Activity | Audit trail for the current user |

## API Endpoints

All `/api/v1/content-studio/*` endpoints require authentication and one of these roles:
`SUBJECT_SPECIALIST`, `CONTENT_ADMIN`, `PLATFORM_ADMIN`, `SUPER_ADMIN`, `REVIEWER`.

## Key Models

- `CurriculumLesson` — The core content unit with full lifecycle (DRAFT → IN_REVIEW → APPROVED → PUBLISHED → ARCHIVED)
- `LessonSection` — Drag-and-drop sections within a lesson
- `ContentTemplate` — Reusable lesson templates
- `MediaAsset` — Multimedia assets (video, audio, image, diagram, etc.)
- `LessonReview` — Peer/quality reviews with approval decisions
- `PublishingQueue` — Queued publications with scheduling
- `ContentImprovement` — AI-generated improvement suggestions
