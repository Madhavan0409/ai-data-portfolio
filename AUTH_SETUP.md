# AI Knowledge Platform — Supabase authentication patch

This patch keeps the existing React pages, FastAPI AI/RAG pipeline, and SQLite database. It adds Supabase email/password + Google OAuth UI, password recovery, bearer-token API calls, FastAPI JWT verification, and per-user ownership filters.

## 1. Back up the database before starting

From the project root in PowerShell:

```powershell
Copy-Item .\data\app.db .\data\app.before-auth.db
```

Do not delete or overwrite this backup until the migration and data checks are complete.

## 2. Frontend environment

Keep `frontend/.env.local` (never commit it) and ensure it contains:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_API_BASE_URL=http://localhost:8000
```

Only the Supabase URL and publishable key belong in the browser. Never put a Supabase secret/service-role key in a `VITE_` variable.

## 3. Backend environment

Add this to the project-root `.env`, alongside the existing Ollama variables:

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
```

Do not put the publishable key or service-role key here for JWT verification. If the project uses an asymmetric JWT signing key (ES256 or RS256), the backend verifies it against the Supabase JWKS endpoint. If it still uses legacy HS256, configure `SUPABASE_JWT_SECRET` in this backend-only `.env` using the JWT secret from Supabase's signing-key settings. Never expose that secret to the frontend or source control. Prefer migrating the Supabase project to an asymmetric signing key.

## 4. Install backend JWT dependency

Activate the existing `.venv`, then from the project root:

```powershell
pip install -r .\backend\requirements-auth.txt
```

Keep all of your existing backend dependencies installed; this file adds only PyJWT with cryptography support.

## 5. Supabase dashboard settings

In Authentication → URL Configuration:

- Site URL: `http://localhost:5173`
- Redirect URLs: add `http://localhost:5173/**`

In Authentication → Providers → Google, enable Google and enter the OAuth Client ID and Client Secret from your Google Cloud OAuth client. Add the Supabase callback URL shown on that provider page to Google Cloud's authorized redirect URIs. Google sign-in will not work until this provider setup is complete.

For email signup, keep email confirmation enabled if desired. Configure a custom SMTP provider before production; Supabase's default email service is rate-limited.

## 6. Start locally

Restart both processes after environment changes:

```powershell
# Terminal 1 — project root
python -m uvicorn backend.main:app --reload

# Terminal 2 — frontend folder
cd frontend
npm run dev
```

The first authenticated account that calls `/api/v1/auth/claim-legacy-data` claims the old unowned conversations and documents. The frontend calls this automatically after login. **Sign in with your own account first, before enabling public signup or sharing the app.** The claim is one-time and idempotent. Existing messages belong to their conversation, and document chunks belong to their parent document, so they inherit ownership through those parent records.

## 7. Security behavior

- Every chat, conversation, document upload/list/delete, search, and document-Q&A endpoint requires a valid Supabase access token.
- Conversation IDs and document IDs are always checked against the authenticated user's ownership.
- Semantic search, FTS5 keyword search, and context-window expansion are scoped to the authenticated user's documents.
- `/`, `/health`, and `/api/v1/status` remain public because they expose no user data.
- SQLite user ownership columns are added as nullable columns so existing rows are preserved. The one-time claim operation assigns old rows to the first authenticated account.

## 8. Validation checklist

1. Sign up using your own email and confirm it if email verification is enabled.
2. Sign in; the existing dashboard should appear and old conversations/documents should remain visible.
3. Send a chat message, upload a PDF, run document search and document Q&A.
4. Sign out and sign in again; the session should restore.
5. Test forgot-password and complete the email reset flow.
6. Configure Google provider and test Google sign-in.
7. Create a second test account. It must see zero of the first account's conversations/documents, and it must not be able to open/delete a first-account ID.
8. Verify unauthenticated API requests return HTTP 401.

Do not deploy until all checks pass. Do not share the `.env`, `.env.local`, or database backup.
