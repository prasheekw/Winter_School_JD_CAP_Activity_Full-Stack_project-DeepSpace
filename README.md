# DeepSpace Frontend

Frontend web application for **DeepSpace**, an AI-powered scientific research explorer and personal research assistant integrated with the DeepSpace FastAPI backend.

## Technology Stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS v4
- React Router v7
- Axios (configured with `withCredentials: true` for HttpOnly cookie auth)
- Lucide React icons

## Setup Instructions

1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Configure `VITE_API_BASE_URL` (default: `http://localhost:8000`).
4. Start the development server:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:5173`.
5. Build for production:
   ```bash
   npm run build
   ```

## Application Routes

| Route | Access | Description |
|---|---|---|
| `/` and `/discover` | Public (Guest & Authenticated) | Default home page for searching arXiv papers |
| `/papers/*` | Public (Guest & Authenticated) | Paper details view (uses route state or `/papers/{arxiv_id}` fallback) |
| `/login` | Public | Google OAuth login entry (`GET /auth/login`) |
| `/library` | Authenticated | Personal saved-papers library (`GET /saved-papers/list_saved_papers`, `DELETE /saved-papers/{id}`) |
| `/assistant` | Authenticated | AI Research Assistant (`POST /assistant/ask`) |
| `/talk-to-papers` | Authenticated | RAG conversation UI over saved papers (`src/services/ragService.ts` placeholder) |

## Architecture

- `src/services/apiClient.ts` — Shared Axios instance with `withCredentials: true` and single-flight `POST /auth/refresh` retry on `401`.
- `src/services/authService.ts` — Google OAuth redirect, `/auth/me`, and `/auth/logout`.
- `src/services/paperService.ts` — arXiv discovery (`GET /papers/discover`) and stored paper lookup (`GET /papers/{arxiv_id}`).
- `src/services/savedPaperService.ts` — Save, list, and delete saved papers.
- `src/services/assistantService.ts` — General AI research report generation (`POST /assistant/ask`).
- `src/services/ragService.ts` — Isolated placeholder adapter for the upcoming Talk to Papers (RAG) endpoint.
- `src/context/AuthContext.tsx` & `src/context/SavedPapersContext.tsx` — Shared authentication and library state.

## Required Backend Changes for Full End-to-End Integration

1. **CORS Middleware (`app/main.py`)**: FastAPI does not currently configure `CORSMiddleware`. Add `CORSMiddleware` with `allow_origins=["http://localhost:5173"]` (and production frontend origin) plus `allow_credentials=True` so browser requests with HttpOnly cookies succeed.
2. **Google OAuth Post-Login Redirect (`app/routers/auth.py`)**: `GET /auth/google/callback` currently returns JSON (`200 OK`) after setting `access_token` and `refresh_token` cookies. Update it to redirect (`RedirectResponse`) back to the frontend origin (e.g., `http://localhost:5173/`).
3. **Public Guest Access on Paper Routes (`app/routers/papers.py`)**: The `/papers` router currently enforces `dependencies=[Depends(get_current_user)]` at router level. Remove the router-level dependency from `GET /papers/discover` (and `GET /papers/{arxiv_id}`) so unauthenticated guests can search and read paper details. Note also that `GET /papers/{arxiv_id}` currently only queries locally saved papers in the database and returns `404` for unsaved papers; supporting an arXiv fallback (`fetch_paper_by_id`) would enable direct-URL reloads for unsaved papers.
4. **RAG Backend Contract (`POST /rag/ask`)**: Not yet implemented in the backend. The frontend `ragService.ts` expects:
   - **Endpoint**: `POST /rag/ask` (authenticated)
   - **Request JSON**:
     ```json
     {
       "query": "What methodology does this paper use?",
       "saved_paper_ids": [1, 2]
     }
     ```
   - **Response JSON**:
     ```json
     {
       "query": "What methodology does this paper use?",
       "answer": "Markdown-formatted answer grounded in retrieved chunks...",
       "sources": [
         {
           "saved_paper_id": 1,
           "paper_id": 101,
           "canonical_arxiv_id": "2401.12345",
           "title": "Example Paper Title",
           "abstract_url": "https://arxiv.org/abs/2401.12345",
           "pdf_url": "https://arxiv.org/pdf/2401.12345",
           "excerpts": ["Relevant retrieved passage..."]
         }
       ]
     }
     ```
