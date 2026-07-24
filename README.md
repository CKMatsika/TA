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

## Next steps to build out

1. Wire the AI routes in `apps/backend/src/routes/ai.ts` to a real vector
   store (e.g. pgvector, Pinecone, or a local embeddings index) for retrieval.
2. Add authentication (the `auth` stub in the backend is a placeholder).
3. Flesh out grading, attendance, and gradebook screens on desktop/mobile.
4. Add file upload + parsing (PDF/DOCX) for notebook sources.
