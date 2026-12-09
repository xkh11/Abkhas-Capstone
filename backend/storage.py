"""Conversation storage for the assistant's memory.

Postgres (the Supabase database) when DATABASE_URL is set, otherwise memory, which is lost on restart.
Only the server touches these tables: RLS is on and there are no policies (see supabase/001_conversations.sql).
"""
import threading
import uuid
from collections import OrderedDict


def _uuid(value):
    try:
        return str(uuid.UUID(str(value)))
    except ValueError:
        return None


class MemoryStore:
    kind = 'memory'

    def __init__(self, conversations=1000, messages=40):
        self.items, self.max_conversations, self.max_messages = OrderedDict(), conversations, messages
        self.lock = threading.Lock()

    def start(self, user_id=None):
        with self.lock:
            cid = str(uuid.uuid4())
            self.items[cid] = []
            while len(self.items) > self.max_conversations:  # oldest conversation goes first
                self.items.popitem(last=False)
            return cid

    def known(self, cid):
        with self.lock:
            return _uuid(cid) in self.items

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

    def _connect(self):
        # shortcut: one connection per call, fine for a demo; use psycopg_pool when traffic grows
        return self.psycopg.connect(self.url, connect_timeout=4)  # a dead database must not hold a visitor for long

    def start(self, user_id=None):
        with self._connect() as c:
            return str(c.execute('insert into conversations (user_id) values (%s) returning id', (user_id,)).fetchone()[0])

    def known(self, cid):
        cid = _uuid(cid)
        if not cid:
            return False
        with self._connect() as c:
            return c.execute('select 1 from conversations where id = %s', (cid,)).fetchone() is not None

    def add(self, cid, role, content, status=None, sources=()):
        with self._connect() as c:
            c.execute('insert into messages (conversation_id, role, content, status, sources) values (%s, %s, %s, %s, %s)',
                      (cid, role, content, status, self.Jsonb(list(sources))))

    def recent(self, cid, n=4):
        with self._connect() as c:
            rows = c.execute('select role, content from messages where conversation_id = %s order by id desc limit %s', (cid, n)).fetchall()
        return [{'role': r, 'content': t} for r, t in reversed(rows)]


def from_env(environ):
    """Postgres when DATABASE_URL is set and reachable; memory otherwise, with the reason."""
    if environ.get('ABKHAS_EXHIBITION') == '1':
        return MemoryStore(), 'exhibition mode: conversations stay in memory and are gone on restart'
    url = environ.get('DATABASE_URL')
    if not url:
        return MemoryStore(), 'DATABASE_URL is not set'
    try:
        return PostgresStore(url), None
    except Exception as e:  # the site keeps working; health shows why
        return MemoryStore(), f'database unavailable: {type(e).__name__}'
