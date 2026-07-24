# Teacher Assistant

A cross-platform teaching companion: a React + Electron desktop app, a React Native
(Expo) mobile app, and a shared Node/Express backend with a NotebookLM-style,
source-grounded AI layer.

## Structure

```
teacher-assistant/
├── apps/
│   ├── backend/    Express + TypeScript API (classes, notebooks, sources, AI/RAG, Content Studio)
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

`apps/backend/.env` is already set up to use **DeepSeek** (OpenAI-compatible
API) via `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, and `DEEPSEEK_MODEL`. It's
gitignored, so it won't be committed. If you rotate the key, update it there
— `apps/backend/.env.example` shows the same variables without a real value,
for anyone else setting up the project.

## Database

PostgreSQL on port 5433. Prisma v7 with `@prisma/adapter-pg` driver adapter.

```bash
npx prisma migrate dev     # apply migrations
npm run seed               # seed Phase 4 data (resources, prompt templates, etc.)
```

## Core concepts

- **Notebook**: a per-class or per-subject collection of source documents
  (textbooks, past papers, syllabi, notes) the teacher uploads.
- **Source-grounded AI**: every AI answer, summary, or generated resource is
  produced only from the notebook's sources, with citations back to them —
  this is the NotebookLM-style behavior, applied to teaching materials.
- **Lesson/Scheme of work**: structured plans linked to a notebook, term, and class.
- **Content Studio** (Phase 4): generate, review, approve, and publish AI-powered
  learning resources — flashcards, quizzes, mind maps, audio/video overviews.
- **Sync**: desktop and mobile both talk to the same backend API, so data
  created on one device is available on the other.

## API endpoints

### Phase 1-2 (core)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/login` | Login (stub) |
| POST | `/api/v1/auth/register` | Register (stub) |
| GET | `/api/v1/classes` | List classes |
| GET | `/api/v1/notebooks` | List notebooks |
| GET | `/api/v1/lessons` | List lessons |
| POST | `/api/v1/lessons/:lessonId/study-aids` | Generate study aids |
| POST | `/api/v1/ai/generate` | AI generation (mock/provider) |

### Phase 3 (curriculum + sources)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/curriculum` | List curricula |
| GET | `/api/v1/source-library` | List sources |
| POST | `/api/v1/uploads` | Upload source file |
| POST | `/api/v1/notebooks/:notebookId/chat` | Notebook AI chat |

### Phase 4 (Content Studio)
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
| POST | `/api/v1/flashcards/decks/:id/review` | Review flashcards (SM-2) |
| GET | `/api/v1/quizzes` | List quizzes |
| POST | `/api/v1/quizzes/:id/submit` | Submit quiz attempt |
| GET | `/api/v1/mindmaps` | List mind maps |
| GET | `/api/v1/media/audio` | List audio overviews |
| GET | `/api/v1/media/video` | List video overviews |
| GET | `/api/v1/generation-jobs` | List generation jobs |
| GET | `/api/v1/prompt-templates` | List prompt templates |
| GET | `/api/v1/review-queue` | Review queue |

## Resource types (13)

LESSON_SUMMARY, STUDY_GUIDE, FAQ, BRIEFING_DOCUMENT, REVISION_NOTES,
KEY_TERMS, MISCONCEPTIONS, EXAM_GUIDE, FLASHCARD_DECK, QUIZ,
MIND_MAP, AUDIO_OVERVIEW, VIDEO_OVERVIEW

## Resource workflow

```
DRAFT → IN_REVIEW → APPROVED → PUBLISHED
              ↓                    ↓
    CHANGES_REQUESTED         ARCHIVED
              ↓
    (resubmit as DRAFT)
```

## Content Studio (Desktop)

Navigate to **Content Studio** in the sidebar to:
1. Select a notebook and sources
2. Choose a resource type from 13 options
3. Generate with mock AI (instant) or real AI (DeepSeek)
4. Review generated content inline
5. Submit for review, approve/reject, and publish
6. Published resources appear in **Student Resources**

## Student Resources (Desktop)

Navigate to **Student Resources** to view published learning materials:
- Tabbed interface by resource type
- Flashcards with flip interaction
- Quiz attempts with scoring
- Mind map visualization
- Key terms with definitions
- Misconceptions with corrections

## Mock AI mode

All generation endpoints accept `useMock: true` to return deterministic test
data without calling any real AI API. This is the default in the desktop UI.

## Notes

- Auth routes (`/auth/login`, `/auth/register`) are stubs — not yet implemented
- Schools and sources list endpoints are stubs
- The desktop UI defaults to `useMock: true` for all generation
- PostgreSQL is on port 5433 (not the default 5432)
