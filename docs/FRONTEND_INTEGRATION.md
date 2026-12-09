# أبخص | ABKHAS — Frontend & visual identity

Frontend and visual identity of ABKHAS, extracted unchanged from `ABKHAS_AI_v8_COMPLETE.zip` (the current approved version).
No file was redesigned or edited during extraction; `frontend/` is byte-for-byte the v8 copy.

## Contents

```
frontend/                      → the web app (drop into the repository root as `frontend/`)
  index.html                   single-page app (hash router)
  design-system.html           living design-system reference page
  css/tokens.css               colour, type and spacing tokens
  css/ds.css                   design system: components, auth pages, welcome screen, footer
  css/abkhas.css               landing page, halftone textures, hero, Shaheen panel
  css/workspace.css            personal workspace + sidebar, landing story sections,
                               «بداية رحلتك» closing section (approved option B background)
  js/                          app logic, router, translations (AR/EN), API client, accounts, agents
  assets/brand/                current ABKHAS logo, wordmarks, lockups, icons, favicon, loader
  assets/characters/           Shaheen & Hurr artwork, posters, avatars, portraits
  assets/landing/              heritage paintings (hero caravan, Najdi fortress → Riyadh skyline, poster)
  assets/fonts/                abkhas-naskh.woff (Arabic display face)
design/                        → visual identity sources & documentation (optional, recommended)
  BRAND_GUIDELINES.md          brand guidelines: direction, colours, typography, halftone, logo usage
  brand_sheet.html / .png      one-page brand sheet
  tokens.json                  design tokens (source of css/tokens.css)
  characters/                  how the Shaheen & Hurr artwork was produced (+ scripts)
  welcome/                     original welcome painting + processing notes
  tools/                       brand / character export scripts
```

The current logo is kept exactly as approved. None of the logo-redesign explorations are included.

## Running the frontend

The frontend is static files served by the ABKHAS backend at `/app/` (same origin as the API):

- `backend/starlette_app.py` → `Mount('/app', StaticFiles(directory=FRONTEND_DIR, html=True))`, and `/` redirects to `/app/`
- `backend/main.py` (FastAPI) → `app.mount('/app', StaticFiles(...))`

All asset paths are relative (`assets/…`, `css/…`, `js/…`), so the folder works from `/app/` without changes.
Open: `http://127.0.0.1:8000/` after starting the backend.

## Backend dependencies (needed after team integration)

The frontend has **no mock data**: every screen calls the real API through `js/api.js`.

- **Base URL:** same origin by default. To serve the frontend from elsewhere, set `window.PLATFORM_API_BASE`
  before `js/api.js` loads; the backend must then allow that origin (CORS with credentials).
- **Authentication:** server-side session in an **httpOnly cookie** (`SameSite=Lax`) set by `/auth/login` and `/auth/register`.
  Requests use `credentials: 'same-origin'`. Passwords are never stored in the browser.
  The backend must keep the account routes (`backend/auth.py`, `backend/auth_routes.py`) and the SQLite account DB.
- **Account-only endpoints:** the backend returns `401 auth_required` for these when signed out, and the frontend redirects to sign-in:
  `/ideas/analyze`, `/recommendations`, `/opportunities/details`, `/founder/profile`, `/sources/search`, `/localization/{code}`,
  `/forecasts`, `/forecasts/{code}`, `/regulatory-topics/{code}`, `/m04/handoff`.
- **Public Shaheen guide:** `POST /assistant/chat` without a session answers from `config/abkhas_public_kb.json` (backend side).

Endpoints the frontend calls:

| Area | Endpoints |
|---|---|
| Accounts | `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` · `POST /auth/forgot` · `POST /auth/reset` · `PATCH /account` (name, address form) · `POST /account/password` · `POST /account/delete` · `GET/PUT /account/profile` · `GET/POST /account/recommendations` · `DELETE /account/recommendations/{id}` |
| Projects (workspace) | `GET/POST /projects` · `GET /projects/{id}` · `GET /projects/{id}/context` · `GET /projects/{id}/conversation` · `POST /projects/{id}/advisor` · `POST /projects/{id}/plan` · `POST /projects/{id}/roadmap` · `POST /projects/{id}/proposals/{pid}/confirm` · `POST /projects/{id}/proposals/{pid}/reject` |
| Analysis & market | `POST /ideas/analyze` · `POST /recommendations` · `POST /opportunities/details` · `POST /founder/profile` · `POST /sources/search` · `GET /localization/{code}` · `GET /forecasts/{code}` · `GET /regulatory-topics/{code}` · `GET /categories` · `GET /methodology` |
| Agents | `GET /agents` · `POST /assistant/chat` (Shaheen) · `POST /m04/handoff` · `GET /m04/status` (Hurr) · `GET /skills` |
| Status | `GET /health` · `GET /config` · `GET /modules/status` · `GET /rag/status` |

The API contract is described in the backend repository docs (`docs/API.md`, `docs/M04_CONTRACT.md`).

## Verification done on this package

- Every `src`/`href`/`url()` asset reference in the HTML, CSS and JS resolves to a file inside `frontend/` (56 references checked; character images built in JS use the included `assets/characters/*` files).
- No backend code, models, datasets, notebooks, RAG service, virtual environments, caches, backups or preview screenshots are included.
- No credentials, API keys or secrets are present.
- With the v8 backend, the end-to-end suite (landing, accounts, welcome, workspace, sidebar, Shaheen, mobile, privacy) passed 93 checks; 1 was blocked (RAG service not running in the test environment).
