# Teacher Assistant

A cross-platform teaching companion: a React + Electron desktop app, a React Native
(Expo) mobile app, and a shared Node/Express backend with a NotebookLM-style,
source-grounded AI layer.

## Structure

```
teacher-assistant/
├── apps/
│   ├── backend/    Express + TypeScript API (classes, notebooks, sources, AI/RAG)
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

## Core concepts

- **Notebook**: a per-class or per-subject collection of source documents
  (textbooks, past papers, syllabi, notes) the teacher uploads.
- **Source-grounded AI**: every AI answer, summary, or generated resource is
  produced only from the notebook's sources, with citations back to them —
  this is the NotebookLM-style behavior, applied to teaching materials.
- **Lesson/Scheme of work**: structured plans linked to a notebook, term, and class.
- **Sync**: desktop and mobile both talk to the same backend API, so data
  created on one device is available on the other.

## Home-study aids (child/parent-facing, NotebookLM-style per lesson)

`POST /api/v1/lessons/:lessonId/study-aids` generates, from a single lesson's
title/objectives/activities, a full study-aid set for the child to use at
home: a plain-language summary, a glossary of key terms, a 5-question
practice quiz, worked examples (for maths/science-style lessons), and a
short audio-narration script. Calling it again regenerates a fresh set
(so quizzes aren't just memorized). Pass `{ "language": "sn" }` or
`"nd"` to generate in Shona or Ndebele instead of English.

`GET /api/v1/lessons/:lessonId/study-aids` returns all sets generated for
that lesson.

On desktop, the **Lessons** page lets you create a sample lesson and
generate/view its study aids end-to-end against the running backend.

This is the core differentiator from generic content-library apps: the
study aids are generated from what *this* teacher actually taught, not
a fixed curriculum, so they're always relevant to what the child is
being assessed on.

## Next steps to build out

1. Wire the AI routes in `apps/backend/src/routes/ai.ts` and
   `study-aids.ts` to a real vector store (e.g. pgvector, Pinecone, or a
   local embeddings index) so generation pulls from the notebook's actual
   uploaded sources, not just the lesson's title/objectives.
2. Add authentication (the `auth` stub in the backend is a placeholder),
   plus lightweight parent/child accounts separate from the teacher's.
3. Add offline caching of generated study aids on mobile (AsyncStorage or
   SQLite) so a child can study without data once a lesson has synced.
4. Add a WhatsApp digest job that sends parents a summary of what was
   studied and how the child did on the practice quiz.
5. Add file upload + parsing (PDF/DOCX) for notebook sources.
6. Persist lessons/study-aids to a real database instead of in-memory arrays.
