# Knowledge AI — Frontend

React + TypeScript + Vite single-page app for the [AI Knowledge Platform](../README.md).

## Stack

- React 19 + TypeScript
- Vite 8
- Supabase JS (email/password + Google OAuth)
- Lucide React icons

## Setup

```bash
npm install
```

Create `.env.local` (never commit it):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_API_BASE_URL=http://localhost:8000
```

Start the dev server:

```bash
npm run dev
```

Open <http://localhost:5173>.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite with HMR |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## Structure

```text
src/
├── components/       # Auth, Chat, Knowledge Base, Document Q&A, Settings
├── context/          # Supabase auth provider and hooks
├── lib/supabase.ts   # Supabase client
├── services/api.ts   # Authenticated API client
├── App.tsx           # Shell, navigation and dashboard
└── main.tsx
```

## Notes

- Every API call attaches the Supabase access token as a bearer token.
- The backend verifies the token; the frontend never trusts a user ID from local storage.
- Only publishable Supabase values belong in `VITE_` variables. Never put a service-role key or an LLM API key in the browser.

See the [root README](../README.md) for the backend, database and RAG setup.
