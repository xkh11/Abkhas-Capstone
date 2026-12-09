"""Abkhas server: the website, the assistant (Shaheen and Hur) and the recommender, on one origin.

Run from the repo root:
    .venv\\Scripts\\python -m uvicorn backend.main:app --port 8000
then open http://127.0.0.1:8000 (the site) or http://127.0.0.1:8000/docs (the API).

Settings come from environment variables only (see .env.example); no key is ever sent to the browser
except the public Supabase URL and anon key, through /config.js.
"""
import json
import os
import re
import threading
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

SITE = Path(__file__).resolve().parents[1] / 'site'
HISTORY = 4  # messages the assistant sees; it uses them to understand follow-ups, never as evidence
IDLE_SECONDS = 180  # exhibition mode: after this long without a question, the next one starts a new conversation


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=1000)
    lang: str | None = None
    role: Literal['shaheen', 'hur'] = 'shaheen'
    context: dict = {}  # Hur only: the category and the idea fields the engine allows (rag/engine.py PROJECT_FIELDS)
    conversation_id: str | None = None

    @field_validator('context')
    @classmethod
    def small_context(cls, v):
        # The engine trims the fields anyway; this keeps a huge body from reaching it at all.
        if len(v) > 30 or len(json.dumps(v, ensure_ascii=False)) > 4000:
            raise ValueError('context is too large')
        return v


class IdeaText(BaseModel):
    text: str = Field(min_length=3, max_length=2000)


class RegistrationEmail(BaseModel):
    email: str = Field(min_length=3, max_length=254)

    @field_validator('email')
    @classmethod
    def valid_email(cls, value):
        if not re.fullmatch(r'[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+', value):
            raise ValueError('invalid email')
        return value.lower()


def registered_email(database_url, email):
    import psycopg

    with psycopg.connect(database_url, connect_timeout=4) as connection:
        connection.execute('set local statement_timeout = 3000')
        return connection.execute(
            'select exists (select 1 from auth.users where lower(email) = %s)', (email,)
        ).fetchone()[0]


class Analysis(BaseModel, extra='allow'):
    category: str


class Founder(BaseModel):
    skills: list[str] = []
    hours_per_week: int = Field(20, ge=1, le=80)
    capital_sar: int = Field(100000, ge=0)
    experience: list[str] = []
    interests: list[str] = []
    idea: str = Field('', max_length=500)


def unavailable(role, cid=None, reason=None, code=503):
    body = {'status': 'unavailable', 'answer': '', 'sources': [], 'role': role, 'conversation_id': cid}
    return JSONResponse({**body, **({'reason': reason} if reason else {})}, status_code=code)


def create_app(assistant=None, recommender=None, store=None, environ=os.environ, rate_per_min=None, clock=time.time):
    """Everything is injectable so the tests run without OpenRouter, the database or the language model.

    ABKHAS_EXHIBITION=1 is for a public stand (one laptop, many visitors): 60 questions a minute instead of 8,
    conversations only in memory, and a new conversation after three idle minutes. ABKHAS_RATE_PER_MIN overrides the rate."""
    exhibition = environ.get('ABKHAS_EXHIBITION') == '1'
    if rate_per_min is None:
        rate_per_min = int(environ.get('ABKHAS_RATE_PER_MIN') or (60 if exhibition else 8))
    idle = IDLE_SECONDS if exhibition else None
    if store is None:
        from .storage import from_env
        store, store_note = from_env(environ)
    else:
        store_note = None
    if assistant is None:
        from .assistant import Assistant
        assistant = Assistant(environ)
        threading.Thread(target=assistant.load, daemon=True).start()  # the site is up while the engine loads
    if recommender is None:
        from .recommendation import Recommender
        recommender = Recommender()
        threading.Thread(target=recommender.warm, daemon=True).start()

    app = FastAPI(title='Abkhas API')
    hits = defaultdict(deque)
    seen = {}  # conversation id -> time of its last answer

    def limited(request, scope='assistant'):
        peer = request.client.host if request.client else '?'
        client = request.headers.get('x-forwarded-for', peer).split(',')[0].strip() if scope == 'assistant' else peer
        now, q = clock(), hits[scope, client]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= rate_per_min:
            return True
        q.append(now)
        return False

    def check_code(code):
        if code not in recommender.names:
            raise HTTPException(404, f'unknown category: {code}')

    @app.get('/api/health')
    def health():
        return {'ok': True, 'assistant': assistant.state, 'rag_loaded': assistant.state == 'ready',
                'storage': store.kind, **({'storage_note': store_note} if store_note else {})}

    @app.post('/api/auth/email-availability')
    def email_availability(body: RegistrationEmail, request: Request):
        if limited(request, 'email-availability'):
            raise HTTPException(429, 'Too many email checks')
        # This check only warns early. Supabase's signUp still refuses an email that is taken (site/js/api.js register),
        # so without the database the form goes on instead of blocking every signup.
        database_url = environ.get('DATABASE_URL')
        try:
            available = not registered_email(database_url, body.email) if database_url else True
        except Exception:
            available = True
        return JSONResponse({'available': available}, headers={'Cache-Control': 'no-store'})

    def safe(call, default=None):
        try:
            return call()
        except Exception:  # a database hiccup costs the conversation memory, never the answer
            return default

    @app.post('/api/assistant')
    def ask(q: Question, request: Request):
        cid = q.conversation_id if q.conversation_id and safe(lambda: store.known(q.conversation_id), False) else None
        if cid and idle and clock() - seen.get(cid, 0) > idle:
            cid = None  # a new visitor: their follow-up must not be read against the last visitor's questions
        if limited(request):
            return unavailable(q.role, cid, 'rate_limited', 429)
        if assistant.state != 'ready':
            return unavailable(q.role, cid, assistant.state)
        cid = cid or safe(store.start)
        history = safe(lambda: store.recent(cid, HISTORY), []) if cid else []
        try:
            r = assistant.ask(q.question.strip(), history, q.role, q.context)
        except Exception:
            return unavailable(q.role, cid, 'error', 500)
        if r is None:
            return unavailable(q.role, cid, 'busy')
        if cid and r['status'] != 'unavailable' and r['answer']:
            safe(lambda: store.add(cid, 'user', q.question.strip()))
            safe(lambda: store.add(cid, 'assistant', r['answer'], r['status'], r['sources']))
            if len(seen) > 5000:
                seen.clear()  # shortcut: forgets every conversation's time at once; fine for one stand
            seen[cid] = clock()
        return {**r, 'role': q.role, 'conversation_id': cid}

    @app.get('/api/categories')
    def categories():
        return recommender.scores()

    @app.get('/api/categories/{code}')
    def category(code: str):
        check_code(code)
        return recommender.details(code)

    @app.post('/api/classify')
    def classify(idea: IdeaText):
        return recommender.classify(idea.text)

    @app.post('/api/analyze')
    def analyze(idea: Analysis):
        check_code(idea.category)
        s = recommender.scores()[idea.category]
        return {'category': idea.category, **{k: s[k] for k in ('priority', 'level', 'evidence', 'gap', 'pain', 'demand', 'regulatory', 'rel', 'low')}}

    @app.get('/api/skills')
    def skills():
        return recommender.skills

    @app.post('/api/recommend')
    def recommend(founder: Founder):
        for code in founder.experience + founder.interests:
            check_code(code)
        unknown = set(founder.skills) - set(recommender.skills)
        if unknown:
            raise HTTPException(422, f'unknown skills: {sorted(unknown)}')
        return recommender.recommend(founder.model_dump())

    @app.get('/config.js')
    def config():
        public = {'SUPABASE_URL': environ.get('SUPABASE_URL', ''), 'SUPABASE_ANON_KEY': environ.get('SUPABASE_ANON_KEY', '')}
        return Response(f'window.ABKHAS_CONFIG = {json.dumps(public)};\n', media_type='application/javascript',
                        headers={'Cache-Control': 'no-store'})

    @app.middleware('http')
    async def security_headers(request, call_next):
        response = await call_next(request)
        response.headers['X-Content-Type-Options'] = 'nosniff'
        # site files: the browser checks for a newer copy each time (a cheap 304 if unchanged),
        # so an update shows without Ctrl+F5
        if not request.url.path.startswith('/api/') and 'cache-control' not in response.headers:
            response.headers['Cache-Control'] = 'no-cache'
        return response

    app.mount('/', StaticFiles(directory=SITE, html=True), name='site')  # last, so the API routes win
    return app


app = create_app() if os.environ.get('ABKHAS_NO_APP') != '1' else None
