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

from fastapi import Body, FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator

SITE = Path(__file__).resolve().parents[1] / 'site'
HISTORY = 4  # messages the assistant sees; it uses them to understand follow-ups, never as evidence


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


class Saved(BaseModel):
    codes: list[str] = Field(default_factory=list, max_length=50)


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


def create_app(assistant=None, recommender=None, store=None, environ=os.environ, rate_per_min=8, auth=None):
    """Everything is injectable so the tests run without OpenRouter, the database, Supabase Auth or the language model."""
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

    if auth is None:
        from .auth import from_env as auth_from_env
        auth = auth_from_env(environ)

    app = FastAPI(title='Abkhas API')
    hits = defaultdict(deque)

    def limited(request, scope='assistant'):
        peer = request.client.host if request.client else '?'
        client = request.headers.get('x-forwarded-for', peer).split(',')[0].strip() if scope == 'assistant' else peer
        now, q = time.time(), hits[scope, client]
        while q and now - q[0] > 60:
            q.popleft()
        if len(q) >= rate_per_min:
            return True
        q.append(now)
        return False

    def check_code(code):
        if code not in recommender.names:
            raise HTTPException(404, f'unknown category: {code}')

    def me(authorization):
        """The logged-in user's id, or 401. Projects are kept on the server only when login and the tables are on."""
        if not auth.enabled or not getattr(store, 'user_data', False):
            raise HTTPException(503, 'user storage is off')
        uid = auth.user_id(authorization)
        if not uid:
            raise HTTPException(401, 'login required')
        return uid

    @app.get('/api/health')
    def health():
        return {'ok': True, 'assistant': assistant.state, 'rag_loaded': assistant.state == 'ready',
                'storage': store.kind, 'login': auth.enabled,
                'user_data': bool(auth.enabled and getattr(store, 'user_data', False)),
                **({'storage_note': store_note} if store_note else {})}

    @app.post('/api/auth/email-availability')
    def email_availability(body: RegistrationEmail, request: Request):
        if limited(request, 'email-availability'):
            raise HTTPException(429, 'Too many email checks')
        database_url = environ.get('DATABASE_URL')
        if not database_url:
            raise HTTPException(503, 'Email verification is unavailable')
        try:
            available = not registered_email(database_url, body.email)
        except Exception:
            raise HTTPException(503, 'Email verification is unavailable') from None
        return JSONResponse({'available': available}, headers={'Cache-Control': 'no-store'})

    @app.post('/api/assistant')
    def ask(q: Question, request: Request, authorization: str | None = Header(None)):
        uid = auth.user_id(authorization)  # None for guests; links the conversation to the user when logged in
        cid = q.conversation_id if q.conversation_id and store.known(q.conversation_id, uid) else None
        if limited(request):
            return unavailable(q.role, cid, 'rate_limited', 429)
        if assistant.state != 'ready':
            return unavailable(q.role, cid, assistant.state)
        cid = cid or store.start(uid)
        history = store.recent(cid, HISTORY)
        try:
            r = assistant.ask(q.question.strip(), history, q.role, q.context)
        except Exception:
            return unavailable(q.role, cid, 'error', 500)
        if r is None:
            return unavailable(q.role, cid, 'busy')
        if r['status'] != 'unavailable' and r['answer']:
            store.add(cid, 'user', q.question.strip())
            store.add(cid, 'assistant', r['answer'], r['status'], r['sources'])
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

    # ---- the logged-in user's projects and saved categories (replaces the browser-only copy) ----
    @app.get('/api/me/ideas')
    def my_ideas(authorization: str | None = Header(None)):
        return {'ideas': store.list_ideas(me(authorization))}

    @app.put('/api/me/ideas/{idea_id}')
    def save_my_idea(idea_id: str, idea: dict = Body(...), authorization: str | None = Header(None)):
        from .storage import UserDataError
        uid = me(authorization)
        try:
            return store.save_idea(uid, idea_id, idea)
        except UserDataError as e:
            raise HTTPException(422, str(e))

    @app.delete('/api/me/ideas/{idea_id}')
    def delete_my_idea(idea_id: str, authorization: str | None = Header(None)):
        return {'deleted': store.delete_idea(me(authorization), idea_id)}

    @app.get('/api/me/saved')
    def my_saved(authorization: str | None = Header(None)):
        return {'codes': store.get_saved(me(authorization))}

    @app.put('/api/me/saved')
    def save_my_saved(saved: Saved, authorization: str | None = Header(None)):
        uid = me(authorization)
        for code in saved.codes:
            check_code(code)
        return {'codes': store.set_saved(uid, saved.codes)}

    @app.get('/config.js')
    def config():
        public = {'SUPABASE_URL': environ.get('SUPABASE_URL', ''), 'SUPABASE_ANON_KEY': environ.get('SUPABASE_ANON_KEY', '')}
        return Response(f'window.ABKHAS_CONFIG = {json.dumps(public)};\n', media_type='application/javascript',
                        headers={'Cache-Control': 'no-store'})

    @app.middleware('http')
    async def security_headers(request, call_next):
        response = await call_next(request)
        response.headers['X-Content-Type-Options'] = 'nosniff'
        return response

    app.mount('/', StaticFiles(directory=SITE, html=True), name='site')  # last, so the API routes win
    return app


app = create_app() if os.environ.get('ABKHAS_NO_APP') != '1' else None
