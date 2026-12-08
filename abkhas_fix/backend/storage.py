"""Server storage: the assistant's conversations, and each logged-in user's projects (ideas) and saved categories.

Postgres (the Supabase database) when DATABASE_URL is set, otherwise memory, which is lost on restart.
Only the server touches these tables: RLS is on and there are no policies
(see supabase/001_conversations.sql and supabase/002_user_data.sql).
"""
import json
import re
import threading
import uuid
from collections import OrderedDict


def _uuid(value):
    try:
        return str(uuid.UUID(str(value)))
    except ValueError:
        return None


IDEA_ID = re.compile(r'^[A-Za-z0-9_-]{1,64}$')
MAX_IDEAS = 100           # per user
MAX_IDEA_BYTES = 50_000   # one project as JSON


class UserDataError(ValueError):
    """The request is wrong (bad id, too big, too many); the route answers 4xx."""


def check_idea(idea_id, data):
    if not IDEA_ID.match(idea_id or ''):
        raise UserDataError('bad idea id')
    if not isinstance(data, dict):
        raise UserDataError('idea must be an object')
    if len(json.dumps(data, ensure_ascii=False).encode()) > MAX_IDEA_BYTES:
        raise UserDataError('idea is too large')
    return {**data, 'id': idea_id}


def _owner_ok(owner, user_id):
    # a guest conversation can be continued by anyone who has its id; a user's conversation only by that user
    return owner is None or owner == user_id


class MemoryStore:
    kind = 'memory'
    user_data = True

    def __init__(self, conversations=1000, messages=40):
        self.items, self.max_conversations, self.max_messages = OrderedDict(), conversations, messages
        self.owners, self.ideas, self.saved = {}, {}, {}
        self.lock = threading.Lock()

    def start(self, user_id=None):
        with self.lock:
            cid = str(uuid.uuid4())
            self.items[cid] = []
            self.owners[cid] = user_id
            while len(self.items) > self.max_conversations:  # oldest conversation goes first
                old, _ = self.items.popitem(last=False)
                self.owners.pop(old, None)
            return cid

    def known(self, cid, user_id=None):
        with self.lock:
            cid = _uuid(cid)
            return cid in self.items and _owner_ok(self.owners.get(cid), user_id)

    def owner(self, cid):
        with self.lock:
            return self.owners.get(_uuid(cid))

    # ---- a user's projects and saved categories ----
    def list_ideas(self, user_id):
        with self.lock:
            return [dict(v) for v in reversed(list(self.ideas.get(user_id, {}).values()))]

    def save_idea(self, user_id, idea_id, data):
        idea = check_idea(idea_id, data)
        with self.lock:
            mine = self.ideas.setdefault(user_id, OrderedDict())
            if idea_id not in mine and len(mine) >= MAX_IDEAS:
                raise UserDataError('too many ideas')
            mine.pop(idea_id, None)
            mine[idea_id] = idea  # newest last; list_ideas returns newest first
            return dict(idea)

    def delete_idea(self, user_id, idea_id):
        with self.lock:
            return self.ideas.get(user_id, {}).pop(idea_id, None) is not None

    def get_saved(self, user_id):
        with self.lock:
            return list(self.saved.get(user_id, []))

    def set_saved(self, user_id, codes):
        with self.lock:
            self.saved[user_id] = list(dict.fromkeys(codes))
            return list(self.saved[user_id])

    def add(self, cid, role, content, status=None, sources=()):
        with self.lock:
            log = self.items.setdefault(cid, [])
            log.append({'role': role, 'content': content})
            del log[:-self.max_messages]

    def recent(self, cid, n=4):
        with self.lock:
            return [dict(m) for m in self.items.get(cid, [])[-n:]]


class PostgresStore:
    kind = 'supabase'

    def __init__(self, url):
        import psycopg
        from psycopg.types.json import Jsonb
        self.psycopg, self.Jsonb, self.url = psycopg, Jsonb, url
        with self._connect() as c:  # fails at start if the tables are missing
            c.execute('select 1 from conversations limit 1')
        try:  # 002_user_data.sql is optional: without it projects stay in the browser
            with self._connect() as c:
                c.execute('select 1 from user_ideas limit 1')
                c.execute('select 1 from user_saved limit 1')
            self.user_data = True
        except Exception:
            self.user_data = False

    def _connect(self):
        # shortcut: one connection per call, fine for a demo; use psycopg_pool when traffic grows
        return self.psycopg.connect(self.url, connect_timeout=10)

    def start(self, user_id=None):
        with self._connect() as c:
            return str(c.execute('insert into conversations (user_id) values (%s) returning id', (user_id,)).fetchone()[0])

    def known(self, cid, user_id=None):
        cid = _uuid(cid)
        if not cid:
            return False
        with self._connect() as c:
            row = c.execute('select user_id from conversations where id = %s', (cid,)).fetchone()
        return row is not None and _owner_ok(row[0], user_id)

    def owner(self, cid):
        cid = _uuid(cid)
        if not cid:
            return None
        with self._connect() as c:
            row = c.execute('select user_id from conversations where id = %s', (cid,)).fetchone()
        return row[0] if row else None

    def add(self, cid, role, content, status=None, sources=()):
        with self._connect() as c:
            c.execute('insert into messages (conversation_id, role, content, status, sources) values (%s, %s, %s, %s, %s)',
                      (cid, role, content, status, self.Jsonb(list(sources))))

    def recent(self, cid, n=4):
        with self._connect() as c:
            rows = c.execute('select role, content from messages where conversation_id = %s order by id desc limit %s', (cid, n)).fetchall()
        return [{'role': r, 'content': t} for r, t in reversed(rows)]

    # ---- a user's projects and saved categories ----
    def list_ideas(self, user_id):
        with self._connect() as c:
            rows = c.execute('select data from user_ideas where user_id = %s order by updated_at desc limit %s',
                             (user_id, MAX_IDEAS)).fetchall()
        return [r[0] for r in rows]

    def save_idea(self, user_id, idea_id, data):
        idea = check_idea(idea_id, data)
        with self._connect() as c:
            exists = c.execute('select 1 from user_ideas where user_id = %s and idea_id = %s', (user_id, idea_id)).fetchone()
            if not exists and c.execute('select count(*) from user_ideas where user_id = %s', (user_id,)).fetchone()[0] >= MAX_IDEAS:
                raise UserDataError('too many ideas')
            c.execute("""insert into user_ideas (user_id, idea_id, data) values (%s, %s, %s)
                         on conflict (user_id, idea_id) do update set data = excluded.data, updated_at = now()""",
                      (user_id, idea_id, self.Jsonb(idea)))
        return idea

    def delete_idea(self, user_id, idea_id):
        with self._connect() as c:
            return c.execute('delete from user_ideas where user_id = %s and idea_id = %s', (user_id, idea_id)).rowcount > 0

    def get_saved(self, user_id):
        with self._connect() as c:
            row = c.execute('select codes from user_saved where user_id = %s', (user_id,)).fetchone()
        return list(row[0]) if row else []

    def set_saved(self, user_id, codes):
        codes = list(dict.fromkeys(codes))
        with self._connect() as c:
            c.execute("""insert into user_saved (user_id, codes) values (%s, %s)
                         on conflict (user_id) do update set codes = excluded.codes, updated_at = now()""",
                      (user_id, self.Jsonb(codes)))
        return codes


def from_env(environ):
    """Postgres when DATABASE_URL is set and reachable; memory otherwise, with the reason."""
    url = environ.get('DATABASE_URL')
    if not url:
        return MemoryStore(), 'DATABASE_URL is not set'
    try:
        return PostgresStore(url), None
    except Exception as e:  # the site keeps working; health shows why
        return MemoryStore(), f'database unavailable: {type(e).__name__}'
