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

## Notes

- PostgreSQL is on port 5433 (not the default 5432)
- The desktop UI defaults to `useMock: true` for all generation
- WebSocket runs on `/ws` path
- Auth middleware available but not enforced on existing routes (progressive rollout)
