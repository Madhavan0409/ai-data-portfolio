# AI Knowledge Platform Frontend Update

## Included
- Vibrant orange and black theme retained across the application.
- Dashboard and AI Chat remain connected to the existing FastAPI endpoints.
- Conversation history supports opening, continuing, deleting, searching, and title display.
- Knowledge Base now supports PDF upload (`POST /api/v1/documents/upload`), listing (`GET /api/v1/documents`), filtering, refresh, and deletion (`DELETE /api/v1/documents/{document_id}`).
- Document Q&A now supports asking questions (`GET /api/v1/documents/ask?question=...&top_k=3`) and searching passages (`GET /api/v1/documents/search?question=...&top_k=3`).
- Q&A result rendering recognizes common answer/source response fields and falls back to formatted JSON if the backend returns a different shape.
- Loading, empty, success, error, and responsive states added to the document pages.
- TypeScript check and ESLint completed successfully in the available validation environment.

## Install
Extract this archive over the project's `frontend` folder (keep a backup first), then run from the frontend directory:

```powershell
npm install
npm run dev
```

## Backend assumptions to verify locally
The UI uses the existing API paths and contracts discussed for this project. PDF upload uses multipart form field `file`. The Q&A page supports the usual `answer`/`response` and `sources`/`results` response fields; if the backend uses other field names, its raw JSON is still displayed so the exact mapping can be adjusted without losing the response.

## Validation limitation
The TypeScript build step (`tsc -b`) and ESLint passed. Vite bundling could not run in this Linux environment because the uploaded dependency tree does not contain the Linux Rolldown native binding. Run `npm run build` on the Windows development machine after `npm install`.
