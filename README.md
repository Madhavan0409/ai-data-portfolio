<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&height=200&color=0:0B0B0D,55:1A1208,100:FF6B00&text=KNOWLEDGE%20AI&fontSize=52&fontColor=FFFFFF&fontAlignY=38&desc=AI%20Knowledge%20%26%20Creation%20Platform&descSize=16&descAlignY=60&descColor=FFD9B8" width="100%" alt="Knowledge AI banner"/>

**Chat with your documents. Build a private AI knowledge base.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20Postgres-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
[![Groq](https://img.shields.io/badge/Groq-LLM-F55036?style=flat-square)](https://groq.com)
[![Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)

[Overview](#overview) · [Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Quick start](#quick-start) · [API](#api-reference)

</div>

---

## Overview

**Knowledge AI** is a full-stack, multi-user RAG (Retrieval-Augmented Generation) application. Upload PDFs, ask questions in natural language, and get grounded answers with the source chunks that support them. It also works as a general AI chat workspace with persistent conversation history.

The project combines a React + TypeScript single-page app with a FastAPI backend, Supabase authentication/Postgres, and a hybrid retrieval pipeline built on semantic embeddings, keyword search, and reranking.

### Screenshots

| Secure authentication | Workspace dashboard |
|---|---|
| ![Login screen](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png?v=2) |

> Captured from the running frontend. The dashboard uses demo data so the portfolio screenshot does not expose a private workspace.

---

## Features

### AI workspace
- **Dashboard** with document, conversation and model status cards.
- **AI Chat** with conversation history, titles and per-user isolation.
- **Knowledge Base** for uploading, listing and deleting PDFs.
- **Document Q&A** that answers strictly from retrieved context and returns sources.
- **Settings** for theme, model, temperature and response style.
- **Supabase Auth** — email/password, Google OAuth, password reset and session recovery.

### RAG pipeline
- PDF text extraction with `pypdf` and page-aware chunking.
- Overlapping chunks with heading/list-aware block splitting.
- Embedding generation through Google Gemini.
- **Hybrid retrieval**: cosine-similarity semantic search + PostgreSQL keyword search.
- Neighbour chunk expansion and **LLM reranking**.
- Grounded answers generated with Groq-hosted LLMs.
- Source citations returned with every answer.

### Engineering
- Bearer-token verification against Supabase JWKS (supports asymmetric keys).
- Per-user ownership filters on every document and conversation query.
- Legacy-data claim flow for migrating an anonymous workspace to a user account.
- CORS middleware, health/status endpoints and environment-based configuration.

---

## Architecture

```mermaid
flowchart TD
    U["Browser · React + TypeScript"] -->|"Supabase session (JWT)"| A["FastAPI backend"]
    A --> V["Verify JWT via Supabase JWKS"]
    V --> DB[("Supabase Postgres")]
    A --> P["PDF upload · pypdf"]
    P --> C["Page-aware chunking"]
    C --> E["Gemini embeddings"]
    E --> DB

    U -->|"Question"| Q["Hybrid retrieval"]
    Q --> S["Semantic search"]
    Q --> K["Keyword search"]
    S --> R["Rerank + neighbour expansion"]
    K --> R
    R --> G["Groq LLM"]
    G --> ANS["Grounded answer + sources"]
    ANS --> U

    DB <--> S
    DB <--> K
```

### Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Lucide icons |
| Auth | Supabase Auth (email/password + Google OAuth) |
| Backend | FastAPI, Uvicorn, Pydantic |
| Database | Supabase Postgres via `psycopg` |
| LLMs | Groq (`openai/gpt-oss-20b` by default) |
| Embeddings | Google Gemini (`google-genai`) |
| Retrieval | Cosine similarity, SQL keyword search, hybrid merge, LLM reranking |
| Documents | `pypdf`, `python-multipart` |

---

## Repository structure

```text
ai-data-portfolio/
├── backend/
│   ├── main.py                 # FastAPI app, auth, chat, documents, RAG
│   ├── requirements.txt
│   └── requirements-auth.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Auth, Chat, Knowledge Base, Q&A, Settings
│   │   ├── context/            # Supabase auth provider
│   │   ├── services/api.ts     # Authenticated API client
│   │   └── lib/supabase.ts
│   ├── package.json
│   └── vite.config.ts
├── docs/screenshots/           # README screenshots
├── AUTH_SETUP.md               # Supabase setup guide
├── migrate_sqlite_to_postgres.py
├── test_chunking.py
└── python.py                   # Retrieval debugging helper
```

---

## Quick start

### 1. Clone

```bash
git clone https://github.com/Madhavan0409/ai-data-portfolio.git
cd ai-data-portfolio
```

### 2. Backend

```bash
python -m venv .venv
# Windows
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r backend/requirements.txt
```

Create a `.env` in the project root:

```env
DATABASE_URL=postgresql://...
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_JWT_SECRET=            # only for legacy HS256 projects
GROQ_API_KEY=...
GROQ_MODEL=openai/gpt-oss-20b
GEMINI_API_KEY=...
```

Run the API:

```bash
uvicorn backend.main:app --reload --port 8000
```

- API docs: <http://localhost:8000/docs>
- Health check: <http://localhost:8000/health>

### 3. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_API_BASE_URL=http://localhost:8000
```

```bash
npm run dev
```

Open <http://localhost:5173>. Follow [`AUTH_SETUP.md`](AUTH_SETUP.md) for the Supabase project, database schema and OAuth configuration.

> **Never put a Supabase service-role key or an LLM API key in a `VITE_` variable.** `VITE_` values are shipped to the browser.

---

## API reference

All `/api/v1/*` routes require an `Authorization: Bearer <supabase-access-token>` header.

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Service health check |
| `GET` | `/api/v1/status` | Model and service status |
| `POST` | `/api/v1/chat` | Send a chat message |
| `GET` | `/api/v1/conversations` | List the user's conversations |
| `GET` | `/api/v1/conversations/{id}` | Read a conversation |
| `DELETE` | `/api/v1/conversations/{id}` | Delete a conversation |
| `POST` | `/api/v1/documents/upload` | Upload and index a PDF |
| `GET` | `/api/v1/documents` | List documents |
| `DELETE` | `/api/v1/documents/{id}` | Delete a document and its chunks |
| `GET` | `/api/v1/documents/search?question=...` | Retrieve relevant chunks |
| `GET` | `/api/v1/documents/ask?question=...` | Answer from documents |
| `GET` | `/api/v1/settings` | Read user settings |
| `PUT` | `/api/v1/settings` | Update user settings |
| `DELETE` | `/api/v1/account` | Delete the account |
| `POST` | `/api/v1/auth/claim-legacy-data` | Attach legacy data to an account |

---

## Design notes

- Retrieval runs **semantic + keyword** search and then reranks the merged candidates, which handles exact identifiers (error codes, names) better than embeddings alone.
- Answers are generated only from retrieved context; when context is insufficient the model is instructed to say so instead of inventing an answer.
- Document chunks carry page numbers so citations point back to a real page.
- The JWT is verified server-side; user identity is taken from the verified token, never from the request body.

---

## Roadmap

- [ ] Streaming chat responses
- [ ] Background indexing queue for large PDFs
- [ ] Vector index (pgvector) for larger corpora
- [ ] Evaluations for retrieval quality (recall@k, groundedness)
- [ ] Docker Compose deployment

---

<div align="center">

**Built by [Madhavan C.](https://github.com/Madhavan0409)**

Part of the [Madhavan0409 AI & Data portfolio](https://github.com/Madhavan0409)

</div>
