# Teacher Assistant

A cross-platform teaching companion: a React + Electron desktop app, a React Native
(Expo) mobile app, and a shared Node/Express backend with a NotebookLM-style,
source-grounded AI layer.

## Structure

```
teacher-assistant/
├── apps/
│   ├── backend/    Express + TypeScript API (auth, notebooks, sources, AI/RAG, Content Studio)
│   ├── desktop/    React + Vite + Electron desktop app
│   └── mobile/     React Native (Expo) mobile app
└── packages/
    └── shared/     Shared TypeScript types + API client used by desktop & mobile
```

## Getting started

Requires Node 18+.

```bash
npm install                # installs all workspaces
npm run build:shared       # build shared package first

# in separate terminals:
npm run dev:backend        # http://localhost:4000
npm run dev:desktop        # opens the Electron app
npm run dev:mobile         # starts Expo (scan QR with Expo Go)
```

## Database

PostgreSQL on port 5433. Prisma v7 with `@prisma/adapter-pg` driver adapter.

```bash
npx prisma migrate dev     # apply migrations
npm run seed               # seed Phase 4 data (resources, prompt templates, etc.)
```

## Authentication

JWT-based authentication with access tokens and refresh tokens.

```bash
# Register
POST /api/v1/auth/register
{ "name": "Teacher Name", "email": "teacher@school.zw", "password": "securepass" }

# Login
POST /api/v1/auth/login
{ "email": "teacher@school.zw", "password": "securepass" }
# Returns: { user, accessToken, refreshToken }

# Get current user
GET /api/v1/auth/me
Authorization: Bearer <accessToken>

# Refresh token
POST /api/v1/auth/refresh
{ "refreshToken": "<refreshToken>" }
```

## Core concepts

- **Notebook**: a per-class or per-subject collection of source documents
  (textbooks, past papers, syllabi, notes) the teacher uploads.
- **Source-grounded AI**: every AI answer, summary, or generated resource is
  produced only from the notebook's sources, with citations back to them.
- **Content Studio**: generate, review, approve, and publish AI-powered
  learning resources — flashcards, quizzes, mind maps, audio/video overviews.
- **WebSocket**: real-time progress updates for long-running AI generation jobs.
- **Student Progress**: track flashcard reviews (SM-2 spaced repetition),
  quiz attempts, study sessions, and resource views.

## API endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login (returns JWT) |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| POST | `/api/v1/auth/logout` | Logout (invalidate refresh token) |
| GET | `/api/v1/auth/me` | Get current user (requires auth) |

### Core (Phase 1-2)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/classes` | List classes |
| GET | `/api/v1/notebooks` | List notebooks |
| GET | `/api/v1/lessons` | List lessons |
| POST | `/api/v1/lessons/:lessonId/study-aids` | Generate study aids |
| POST | `/api/v1/ai/generate` | AI generation (mock/provider) |

### Curriculum & Sources (Phase 3)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/curriculum` | List curricula |
| GET | `/api/v1/source-library` | List sources |
| POST | `/api/v1/uploads` | Upload + process source file |
| POST | `/api/v1/notebooks/:notebookId/chat` | Notebook AI chat |

### Content Studio (Phase 4)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/studio/generate-summary` | Generate lesson summary |
| POST | `/api/v1/studio/generate-flashcards` | Generate flashcard deck |
| POST | `/api/v1/studio/generate-quiz` | Generate quiz |
| POST | `/api/v1/studio/generate-mind-map` | Generate mind map |
| POST | `/api/v1/studio/generate-audio` | Generate audio overview |
| POST | `/api/v1/studio/generate-video` | Generate video overview |
| GET | `/api/v1/generated-resources` | List generated resources |
| POST | `/api/v1/generated-resources/:id/submit-review` | Submit for review |
| POST | `/api/v1/generated-resources/:id/approve` | Approve resource |
| POST | `/api/v1/generated-resources/:id/publish` | Publish resource |
| GET | `/api/v1/flashcards/decks` | List flashcard decks |
| GET | `/api/v1/quizzes` | List quizzes |
| GET | `/api/v1/mindmaps` | List mind maps |
| GET | `/api/v1/media/audio` | List audio overviews |
| GET | `/api/v1/media/video` | List video overviews |

### Student Progress (Phase 5)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/progress/sessions` | Start study session |
| POST | `/api/v1/progress/sessions/:id/end` | End study session |
| POST | `/api/v1/progress/flashcards/review` | Record flashcard review |
| POST | `/api/v1/progress/quizzes/:quizId/submit` | Submit quiz attempt |
| POST | `/api/v1/progress/resources/view` | Record resource view |
| GET | `/api/v1/progress/dashboard/:studentId` | Get student dashboard |

### WebSocket
| Event | Description |
|-------|-------------|
| `job:progress` | Real-time generation job progress |
| `job:complete` | Generation job completed |
| `job:error` | Generation job failed |
| `notebook:update` | Notebook content updated |

## AI Providers

The system supports multiple AI providers (abstracted via `ai-provider.ts`):
- **DeepSeek** (default) - OpenAI-compatible
- **OpenAI** - GPT-4o, GPT-4o-mini
- **Google Gemini** - Gemini 2.0 Flash
- **Anthropic** - Claude 3 Haiku
- **Groq** - Llama 3.3 70B

Set `AI_PROVIDER` in `.env` to switch. All generation supports `useMock: true`
for deterministic test data without API calls.

## Resource types (13)

LESSON_SUMMARY, STUDY_GUIDE, FAQ, BRIEFING_DOCUMENT, REVISION_NOTES,
KEY_TERMS, MISCONCEPTIONS, EXAM_GUIDE, FLASHCARD_DECK, QUIZ,
MIND_MAP, AUDIO_OVERVIEW, VIDEO_OVERVIEW

## Resource workflow

```
DRAFT → IN_REVIEW → APPROVED → PUBLISHED
              ↓                    ↓
    CHANGES_REQUESTED         ARCHIVED
```

## File Upload Pipeline

Upload → Extract text (PDF/DOCX/TXT) → Chunk text → Generate embeddings → Store

Supports PDF, DOCX, TXT, Markdown, PPTX files up to 50MB.
Chunks are 800 characters with 200 character overlap.
Embeddings are stored as binary for vector search.

## Phase 6 — Parent Portal & Home Learning

### Parent Registration
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/parent/register` | Register a parent guardian (firstName, lastName, email, password, agreedToTerms, agreedToPrivacy) |
| POST | `/api/v1/parent/verify-email` | Verify email with token |
| POST | `/api/v1/parent/resend-verification` | Resend verification email |
| GET | `/api/v1/parent/profile` | Get parent profile |
| GET | `/api/v1/parent/children` | List children for parent |

### Add Child Wizard (8 steps)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/parent/child/step1` | Personal info (firstName, lastName, preferredName, dateOfBirth, language) |
| POST | `/api/v1/parent/child/step2` | Academic level (curriculumAuthorityId, curriculumFrameworkId, levelId) |
| POST | `/api/v1/parent/child/step3` | Subject enrolment (enrolments: [{subjectId, syllabusId?}]) |
| POST | `/api/v1/parent/child/step4` | School info (schoolId?, country, provinceId?, districtId?) |
| POST | `/api/v1/parent/child/step5` | Consent (consentType, granted) |
| POST | `/api/v1/parent/child/step6` | Credentials (username, temporaryPin) |
| POST | `/api/v1/parent/child/step7` | Preferences (learningStyle?, difficultyPreference?, dailyGoalMinutes?) |
| POST | `/api/v1/parent/child/step8` | Confirm & complete registration |
| GET | `/api/v1/parent/child/:id/progress` | Get wizard progress |

### Curriculum Lookups (Parent-aligned)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/home-curriculum/authorities` | List authorities (ZIMSEC, Cambridge) |
| GET | `/api/v1/home-curriculum/frameworks?authorityId=` | List frameworks |
| GET | `/api/v1/home-curriculum/frameworks/:id/levels` | List levels for framework |
| GET | `/api/v1/home-curriculum/levels/:id/subjects` | List subjects for level |
| GET | `/api/v1/parent/schools/search?country=` | Search schools |
| GET | `/api/v1/parent/geography/countries` | List countries |
| GET | `/api/v1/parent/geography/countries/:id/provinces` | List provinces |
| GET | `/api/v1/parent/geography/provinces/:id/districts` | List districts |

### Lesson Progression & Learning
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/learning/lessons/:lessonId/start` | Start/review a lesson |
| POST | `/api/v1/learning/lessons/:lessonId/quiz` | Record quiz attempt (score, quizLevel) |
| GET | `/api/v1/learning/students/:studentProfileId/progression?subjectId=` | Get lesson progression |
| GET | `/api/v1/learning/students/:studentProfileId/progress` | Get subject progress |
| POST | `/api/v1/learning/lessons/:lessonId/unlock` | Unlock next lesson |

### Homework Study Assistant
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/learning/homework/sessions` | Create homework session (studentProfileId, question, subject?, mode?) |
| POST | `/api/v1/learning/homework/sessions/:sessionId/messages` | Add message to session |
| GET | `/api/v1/learning/homework/sessions?studentProfileId=` | List homework sessions |

### Student Notebooks
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/learning/notebooks` | Create notebook (studentProfileId, title, description?) |
| GET | `/api/v1/learning/notebooks?studentProfileId=` | List notebooks |

### Parent Dashboard
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/parent-dashboard/dashboard` | Get household & children summary |
| GET | `/api/v1/parent-dashboard/children/:id` | Get child detail |
| GET | `/api/v1/parent-dashboard/guidance` | List parent guidance |
| POST | `/api/v1/parent-dashboard/guidance` | Create guidance entry |

### Gamification
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/gamification/points/:studentProfileId` | Get total points + history |
| POST | `/api/v1/gamification/points/award` | Award points (studentProfileId, source, points) |
| GET | `/api/v1/gamification/streak/:studentProfileId` | Get study streak |
| GET | `/api/v1/gamification/achievements/:studentProfileId` | Get student achievements |
| GET | `/api/v1/gamification/leaderboard` | Global leaderboard |

### Mastery Tracking
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/mastery/:studentProfileId` | Get all mastery data (subjects, topics, objectives, competencies) |
| POST | `/api/v1/mastery/subjects` | Update subject mastery |
| POST | `/api/v1/mastery/topics` | Update topic mastery |
| POST | `/api/v1/mastery/objectives` | Update objective mastery |
| POST | `/api/v1/mastery/remediation` | Create remediation plan |
| GET | `/api/v1/mastery/remediation/:studentProfileId` | List remediation plans |
| POST | `/api/v1/mastery/insights` | Create learner insight |
| GET | `/api/v1/mastery/insights/:studentProfileId` | List insights |
| POST | `/api/v1/mastery/recommendations` | Create recommendation |
| GET | `/api/v1/mastery/recommendations/:studentProfileId` | List recommendations |

### Competitions
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/competitions/competitions` | Create competition (name, scope, startDate, endDate) |
| GET | `/api/v1/competitions/competitions` | List competitions |
| GET | `/api/v1/competitions/competitions/:id` | Get competition detail |
| POST | `/api/v1/competitions/competitions/:id/enter` | Enter competition |
| POST | `/api/v1/competitions/competitions/:id/submit` | Submit entry with score |
| POST | `/api/v1/competitions/competitions/:id/awards` | Create award for competition |
| POST | `/api/v1/competitions/awards/:awardId/assign` | Assign award to student |
| GET | `/api/v1/competitions/awards/:studentProfileId` | Get student awards |

### Notifications
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/notifications/notifications` | List notifications |
| GET | `/api/v1/notifications/notifications/unread-count` | Get unread count |
| PUT | `/api/v1/notifications/notifications/:id/read` | Mark notification read |
| PUT | `/api/v1/notifications/notifications/read-all` | Mark all read |

### Student Chat & Resources
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/student-chat/chats` | Create chat (studentProfileId, notebookId) |
| GET | `/api/v1/student-chat/chats?studentProfileId=` | List chats |
| GET | `/api/v1/student-chat/chats/:chatId` | Get chat with messages |
| POST | `/api/v1/student-chat/chats/:chatId/messages` | Add message |
| POST | `/api/v1/student-resources/resources` | Create resource (studentProfileId, notebookId, resourceType, title) |
| GET | `/api/v1/student-resources/resources?studentProfileId=` | List resources |

## Phase 7 — AI Teaching Assistant

Phase 7 adds an AI-powered teaching assistant with tutor conversation engine, adaptive practice, revision planner, writing support, Socratic homework help, parent guidance, safety moderation, and a Subject Specialist copilot.

### AI Route Structure (modular)

All AI routes are under `/api/v1/ai/`:

| Path | Description |
|------|-------------|
| `ai/learning/tutor/conversations` | Tutor conversation CRUD + chat |
| `ai/learning/practice/generate` | Generate practice questions |
| `ai/learning/practice/attempts` | Record practice attempts |
| `ai/learning/adaptive/state/:studentId` | Get adaptive difficulty state |
| `ai/learning/revision/plans` | Revision plan CRUD |
| `ai/learning/revision/items/:id/complete` | Complete revision item |
| `ai/learning/exam-readiness/assess/:studentId/:subjectId` | Assess exam readiness |
| `ai/writing/sessions` | Writing session CRUD + drafts + feedback |
| `ai/assist/copilot/run` | Run Subject Specialist copilot action |
| `ai/assist/copilot/draft-lesson` | Draft lesson plan (AI) |
| `ai/assist/homework/socratic-response` | Generate Socratic homework guidance |
| `ai/assist/homework/check-attempt` | Check homework attempt |
| `ai/safety/quality/check` | Check content quality (AI) |
| `ai/safety/moderation/check` | Moderate content for safety |
| `ai/safety/moderation/cases/:id` | Get moderation case |
| `ai/safety/moderation/safety-events` | List recent safety events |
| `ai/safety/parent-guidance/generate` | Generate parent guidance report |
| `ai/safety/parent-guidance/reports/:householdId` | List parent guidance reports |
| `ai/services/audio` | Audio generation job CRUD |
| `ai/services/ocr` | OCR processing job CRUD |
| `ai/services/summaries` | Tutor session summaries |
| `ai/services/remediation` | Knowledge gap analysis + remediation plans |
| `ai/config/providers` | List AI providers (read-only) |
| `ai/config/models` | List AI models (read-only) |
| `ai/config/flags` | List feature flags (read-only) |
| `ai/config/usage/limits` | View usage limits & records |
| `ai/admin/providers` | CRUD AI providers (admin) |
| `ai/admin/models` | CRUD AI models (admin) |
| `ai/admin/prompts/templates` | Manage prompt templates (admin) |
| `ai/admin/flags/:feature` | Toggle feature flags (admin) |
| `ai/admin/usage/limits` | Set usage limits (admin) |
| `ai/admin/moderation/cases/:id/resolve` | Resolve moderation cases (admin/reviewer) |

### AI Provider Abstraction

Supports DeepSeek, OpenAI, Gemini, Anthropic, Groq, and mock mode. Configure via `.env`:

| Variable | Description |
|----------|-------------|
| `AI_PROVIDER` | Primary provider (deepseek, openai, gemini, anthropic, groq) |
| `AI_USE_MOCK` | `true` to use mock responses |
| `AI_ENABLE_TUTOR` | Enable tutor feature |
| `AI_ENABLE_ADAPTIVE` | Enable adaptive difficulty |
| `AI_ENABLE_REVISION` | Enable revision planner |
| `AI_ENABLE_CONTENT_CHECK` | Enable content quality checks |
| `AI_ENABLE_MODERATION` | Enable content moderation |
| `AI_ENABLE_PARENT_GUIDANCE` | Enable parent guidance |
| `AI_DAILY_CHAT_LIMIT` | Max chats per day per student |
| `AI_MONTHLY_HOUSEHOLD_LIMIT` | Max AI requests per household per month |

### Desktop UI (Phase 7 pages)

| Route | Page | Description |
|-------|------|-------------|
| `/tutor` | AITutor | AI tutor conversation interface |
| `/practice` | Practice | Adaptive practice questions |
| `/writing` | Writing | Writing support with drafts & feedback |
| `/revision` | Revision | AI-powered revision planner |
| `/homework` | HomeworkHelp | Socratic homework assistant |
| `/specialist` | SubjectSpecialist | Curriculum + competition + AI copilot |
| `/parent` | ParentPortal | Child monitoring + AI guidance reports |
| `/admin/ai` | AdminAIControl | Provider config, flags, moderation, usage limits |

## Phase 11 — Learning Intelligence

Phase 11 adds a comprehensive learning intelligence layer with event tracking, mastery scoring, explainable recommendations, weak topic detection, educational risk signals, intervention plans, student insights, parent reports, subject specialist analytics, admin learning outcomes, notification preferences, and background job management.

All endpoints are prefixed with `/api/v1/learning-intelligence/`.

### Learning Events
| Method | Path | Description |
|--------|------|-------------|
| POST | `/events` | Record a learning event |
| GET | `/events` | List events with filters |
| GET | `/events/stats` | Get event count breakdown |

### Mastery Evidence & Decay
| Method | Path | Description |
|--------|------|-------------|
| POST | `/mastery/evidence` | Record mastery evidence |
| GET | `/mastery` | Get all mastery snapshots |
| GET | `/mastery/:objectiveId` | Get objective mastery |
| POST | `/mastery/calculate/:objectiveId` | Recalculate mastery |
| GET | `/mastery/decay-due` | List objectives due for decay review |
| POST | `/mastery/check-decay` | Run decay check (admin) |

### Explainable Recommendations
| Method | Path | Description |
|--------|------|-------------|
| GET | `/recommendations` | List recommendations |
| POST | `/recommendations/generate` | Generate recommendations |
| PATCH | `/recommendations/:id/status` | Update recommendation status |

### Weak Topic Detection
| Method | Path | Description |
|--------|------|-------------|
| GET | `/weak-topics` | Detect and list weak topics |
| GET | `/weak-topics/:topicId` | Get weak topic explanation |

### Educational Risk Signals
| Method | Path | Description |
|--------|------|-------------|
| GET | `/risks` | List risk signals |
| POST | `/risks/calculate` | Calculate risk signals |
| POST | `/risks/:id/resolve` | Resolve a risk signal |

### Intervention Plans
| Method | Path | Description |
|--------|------|-------------|
| GET | `/interventions` | List intervention plans |
| GET | `/interventions/:id` | Get intervention plan |
| POST | `/interventions` | Create intervention plan |
| PATCH | `/interventions/:id/status` | Update plan status |
| POST | `/interventions/:id/tasks` | Add intervention task |
| PATCH | `/interventions/tasks/:taskId/status` | Update task status |
| POST | `/interventions/:id/review` | Record plan review |
| PATCH | `/interventions/:id/adjust-time` | Adjust daily minutes |

### Student Learning Insights
| Method | Path | Description |
|--------|------|-------------|
| GET | `/insights` | Get latest insight |
| GET | `/insights/history` | List insight history |
| POST | `/insights/generate` | Generate new insight |

### Parent Reports
| Method | Path | Description |
|--------|------|-------------|
| GET | `/parent-reports/:studentId` | List parent reports |
| POST | `/parent-reports/:studentId/generate` | Generate parent report |
| GET | `/parent-reports/detail/:reportId` | Get report detail |
| POST | `/parent-reports/:reportId/regenerate` | Regenerate report |

### Subject Specialist Insights
| Method | Path | Description |
|--------|------|-------------|
| GET | `/specialist-insights` | Get specialist insights |
| GET | `/specialist-insights/subject/:subjectId` | Get subject insights |
| GET | `/specialist-insights/objective/:objectiveId` | Get objective insights |

### Admin Learning Outcomes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/admin/metrics` | Compute admin metrics (admin) |
| GET | `/admin/cohorts` | Get cohort metrics (admin) |
| POST | `/admin/aggregate` | Compute cohort aggregation (admin) |

### Notification Preferences
| Method | Path | Description |
|--------|------|-------------|
| GET | `/notification-preferences` | Get preferences |
| PUT | `/notification-preferences/:category/:channel` | Update preference |
| GET | `/notifications` | List notifications |

### Background Jobs
| Method | Path | Description |
|--------|------|-------------|
| GET | `/jobs/pending` | List pending jobs (admin) |
| GET | `/jobs/failed` | List failed jobs (admin) |
| POST | `/jobs/:id/retry` | Retry failed job (admin) |

## Security

- **Global auth enforcement**: All `/api/v1/*` endpoints require a valid JWT (Bearer token) except `/auth/*`, `/parent/register`, and `/parent/verify-email`. Applied at the Express middleware level in `src/app.ts`.
- **Ownership enforcement**: All student-data endpoints verify the authenticated user owns or is linked to the target resource. `src/services/authorization.ts` provides `assertCanAccessStudent`, `assertCanAccessHousehold`, `assertCanAccessConversation`, `assertCanAccessWritingSession`, `assertCanAccessRevisionPlan`, `assertCanAccessOcrJob`, `assertCanAccessAudioJob`, `assertCanAccessRemediationPlan`, `assertCanAccessParentGuidanceReport`, and `assertCanAccessModerationCase`. Parents can access their linked children's data; students can access their own; admins can access all.
- **Role-based access**: Admin endpoints (`/api/v1/ai/admin/*`) require `PLATFORM_ADMIN`, `SUPER_ADMIN`, or appropriate role (verified via `requireRole` middleware in `src/middleware/auth-middleware.ts`).
- **Token validation**: JWT access tokens (default 24h expiry) verified on every request via `verifyToken()`.
- **Global error handler**: Catches unhandled errors with consistent JSON responses (`AuthorizationError` → 403, `SyntaxError` → 400, others → 500).

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `SHADOW_DATABASE_URL` | No | Derived from DATABASE_URL | Shadow DB for migrations |
| `JWT_SECRET` | Yes | — | JWT signing secret |
| `JWT_EXPIRES_IN` | No | `24h` | Access token expiry |
| `AI_PROVIDER` | No | `deepseek` | Default AI provider |
| `DEEPSEEK_API_KEY` | For DeepSeek | — | API key |
| `OPENAI_API_KEY` | For OpenAI | — | API key |
| `GEMINI_API_KEY` | For Gemini | — | API key |
| `ANTHROPIC_API_KEY` | For Anthropic | — | API key |
| `GROQ_API_KEY` | For Groq | — | API key |

## Testing

```bash
# Run all backend tests
cd apps/backend && npx vitest run --reporter=verbose

# Run specific test file
npx vitest run src/__tests__/phase7-security.test.ts

# Type check
npx tsc --noEmit
```

Test coverage:
- **30 Phase 6 integration tests** (`phase6.test.ts`) — parent registration, add-child wizard (8 steps), home curriculum, learning/homework, gamification, competitions, dashboard, notifications, mastery, student chat, resources
- **21 Phase 7 integration tests** (`phase7.test.ts`) — AI tutor, practice questions, adaptive difficulty, revision plans, writing sessions, audio/OCR, providers, usage limits, feature flags, remediation
- **61 security & validation tests** (`phase7-security.test.ts`) — auth enforcement (21 Phase 7 + 8 Phase 6 endpoints), valid/invalid token auth, public endpoint accessibility, admin role protection (3 endpoints), input validation, ownership enforcement (8 tests), moderation safety, authorization helper unit tests, middleware edge cases (7 tests)

**112 tests total** across 3 test files — run with `npx vitest run` in `apps/backend`.

### Shared Runtime Validation

The `@teacher-assistant/shared` package (`packages/shared/src/validators.ts`) provides Zod schemas for critical Phase 7 request/response types:
- `AiGenerationRequestSchema`, `TutorConversationCreateSchema`, `CopilotRequestSchema`
- `PracticeQuestionRequestSchema`, `RevisionPlanRequestSchema`, `ParentGuidanceRequestSchema`
- `HomeworkSessionCreateSchema`, `LoginRequestSchema`, `ParentRegisterSchema`

## Mobile App

React Native (Expo) app with 7 screens:

| Screen | Route | Description |
|--------|-------|-------------|
| Dashboard | `Dashboard` | Class schedule, notebook, AI tools overview |
| Notebook | `Notebook` | Source-grounded AI Q&A |
| Attendance | `Attendance` | Take class attendance |
| AI Tutor | `Tutor` | Personalised home-learning assistant with chat |
| AI Copilot | `Copilot` | Draft lessons, quizzes, and study aids |
| Homework Assistant | `Homework` | Socratic guidance for homework questions |
| Parent Guidance | `ParentGuidance` | Weekly summaries and progress insights |

## CI/CD

GitHub Actions workflow (`.github/workflows/ci.yml`):
- **lint** — TypeScript type-check on backend
- **typecheck** — TypeScript type-check on backend, desktop, and mobile
- **test-backend** (depends on lint + typecheck) — runs backend tests against PostgreSQL 16 with coverage, seeds test data, enforces 70% coverage thresholds
- Triggered on push to `main` and `phase-*` branches, and pull requests against `main`

## Notes

- PostgreSQL is on port 5433 (not the default 5432)
- The desktop UI defaults to `useMock: true` for all generation
- WebSocket runs on `/ws` path
- Auth middleware is enforced globally (see Security section)
