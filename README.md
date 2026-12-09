# Abkhas (أبخص)

Abkhas helps a founder in Saudi Arabia decide which business software (SaaS) to build locally. It ranks 16 software categories by how much room there is for a Saudi product, recommends the categories that fit the founder, and has two assistants that answer questions from official Saudi sources.

Live demo: https://abkhas.calmtree-e9c09d60.germanywestcentral.azurecontainerapps.io/

## The problem
Most business software used in Saudi Arabia is foreign. A founder who wants to build a local alternative has to guess which category is worth it. The signals exist, but they are spread out: app reviews, search trends, government rules and support programmes. Abkhas puts them together in one score per category and explains where each number came from.

## Features
- **Market ranking:** 16 categories ranked by a priority score built from four parts: market gap, customer complaints, demand forecast and regulatory push.
- **Idea check:** the founder describes an idea and the site suggests its top 3 categories, then shows that category's scores, top complaints and best launch month.
- **Founder recommendation:** from the founder's skills, time, capital and experience, the top 3 categories with a fit score, the missing team roles and what they cost.
- **Assistants:** Shaheen answers general questions (laws, fees, support programmes, the site). Hur advises on the founder's own project. Both answer only from official sources, show their sources, and say so when they have none.
- **Project workspace:** saved projects with a roadmap, government requirements, a calendar with reminders, and a dashboard for monthly subscribers and revenue after launch.
- **Investors:** investor accounts can browse launched projects that founders chose to list, and track a deal from interest to investment. Abkhas does not move any money.
- **Arabic and English.**

## How the scores are built
Each team member built one part. Their notebooks and outputs are in `members/`.

| Part | Folder | What it measures |
|---|---|---|
| Gap and complaints | `members/member01` | How well Saudi products cover each category, and the share of negative Arabic reviews that point to a local need |
| Demand | `members/member02` | Google Trends forecast for each category (Holt-Winters) |
| Recommendation | `members/member03` | The idea classifier, the priority score and the founder fit |
| Regulations | `members/member04` | Whether official rules require, prefer or support local software |

Priority = 30% gap + 25% complaints + 30% demand + 15% regulations. Each part is scaled from 0 to 1 across the categories first.

## Tech stack
- **Backend:** Python, FastAPI, Uvicorn
- **Frontend:** plain HTML, CSS and JavaScript, no build step
- **Accounts and data:** Supabase (Auth, Postgres, Storage)
- **Models:** scikit-learn (Logistic Regression on character TF-IDF), sentence-transformers (`paraphrase-multilingual-MiniLM-L12-v2`), pandas
- **Assistants (RAG):** BM25 and TF-IDF search plus `qwen3-embedding-8b` embeddings, answers written by `qwen3.6-27b`, both through OpenRouter
- **Tests:** pytest
- **Deploy:** Docker

## Project structure
```
backend/      FastAPI server: serves the site and the API
  tests/      server tests (no OpenRouter or database needed)
site/         the website (HTML, CSS, JS)
rag/          the assistants' engine, sources and tests
members/      each member's notebook, data and outputs
supabase/     SQL files for the database tables, in order
docs/         deploy and setup notes
design/       brand guidelines and assets
Dockerfile    one container for the whole server
.env.example  the environment variable names, no values
```

## Run it locally
You need Python 3.12 or newer. From the repo root:

**Windows**
```powershell
py -3.13 -m venv .venv
.venv\Scripts\python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv\Scripts\python -m pip install -r backend\requirements.txt
.venv\Scripts\python -m uvicorn backend.main:app --port 8000
```

**macOS / Linux**
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install torch && pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --port 8000
```

Open http://127.0.0.1:8000 for the site and http://127.0.0.1:8000/docs for the API.

- The first run downloads the MiniLM model (about 500 MB) once.
- `/api/health` shows whether the assistant is `loading`, `ready` or in `error`.
- Without Supabase settings the site runs in demo mode and keeps accounts and projects in the browser.
- Without `OPENROUTER_API_KEY` everything works except the assistants, which reply that the service is unavailable.

Or with Docker:
```bash
docker build -t abkhas .
docker run --rm -p 8000:7860 -e OPENROUTER_API_KEY=your_key abkhas
```

## Environment variables
Set them in your system or on the host, never in a committed file. The list is also in `.env.example`.

| Name | Needed for |
|---|---|
| `OPENROUTER_API_KEY` | The assistants |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Login and saved projects. Both are public values, sent to the browser through `/config.js` |
| `DATABASE_URL` | Checking if an email is already registered, and saving assistant conversations. It holds the database password, so it stays on the server |
| `ABKHAS_EXHIBITION` | Set to `1` for a public demo: 60 questions a minute per address instead of 8, conversations kept in memory only, and a new conversation after 3 idle minutes |
| `ASSISTANT_PARALLEL` | Questions answered at the same time (default 3) |
| `ASSISTANT_TIMEOUT` | Seconds one model call may take (default 30) |

## Supabase setup
In the Supabase SQL Editor, run the files in `supabase/` in order, from `001` to `012`. They are safe to run again.

- Every table has Row Level Security on. Users can only read and change their own rows.
- `conversations` and `messages` have no policies, so only the server can use them.
- Investors can read a project only when its founder listed it, and its monthly numbers only when the founder chose to show them.
- `delete_my_account` deletes the user with their projects, profile and conversations.

## Tests
```powershell
.venv\Scripts\python -m pytest backend\tests -q
.venv\Scripts\python -m pytest rag -q
```

## Limits
- The idea classifier was trained and tested on product descriptions, not real founder ideas.
- The assistants' test answers were graded automatically by a language model, not by people yet.
- The category weights are the team's choice. Changing them by ±5% keeps the top two categories the same.

## Team
Capstone project. Data, models and the site were built by the four members listed in `members/`.
