"""Who is calling: checks the Supabase access token the site sends as `Authorization: Bearer <token>`.

The server asks Supabase Auth itself (GET /auth/v1/user), so it needs no JWT secret, only the public
SUPABASE_URL and SUPABASE_ANON_KEY. Answers are cached for a few minutes so a page load costs one check.
Without those two values login is off and every caller is a guest.
"""
import threading
import time


class SupabaseAuth:
    def __init__(self, url, anon_key, client=None, ttl=300, max_cache=2000):
        self.url, self.anon_key = (url or '').rstrip('/'), anon_key or ''
        self.client, self.ttl, self.max_cache = client, ttl, max_cache
        self.cache, self.lock = {}, threading.Lock()

    @property
    def enabled(self):
        return bool(self.url and self.anon_key)

    @staticmethod
    def token(authorization):
        if not authorization or not authorization.lower().startswith('bearer '):
            return None
        tok = authorization[7:].strip()
        return tok if 20 <= len(tok) <= 4096 else None

    def _ask_supabase(self, tok):
        if self.client is None:
            import httpx  # already a server dependency
            self.client = httpx.Client(timeout=5)
        r = self.client.get(f'{self.url}/auth/v1/user', headers={'apikey': self.anon_key, 'Authorization': f'Bearer {tok}'})
        if r.status_code != 200:
            return None
        uid = (r.json() or {}).get('id')
        return str(uid) if uid else None

    def user_id(self, authorization):
        """The Supabase user id, or None for a guest, a bad token or an expired one."""
        tok = self.token(authorization)
        if not tok or not self.enabled:
            return None
        now = time.time()
        with self.lock:
            hit = self.cache.get(tok)
            if hit and hit[1] > now:
                return hit[0]
        try:
            uid = self._ask_supabase(tok)
        except Exception:  # Supabase unreachable: treat as a guest, never crash the request
            return None
        with self.lock:
            if len(self.cache) >= self.max_cache:
                self.cache.clear()
            self.cache[tok] = (uid, now + (self.ttl if uid else 30))
        return uid


def from_env(environ):
    return SupabaseAuth(environ.get('SUPABASE_URL', ''), environ.get('SUPABASE_ANON_KEY', ''))
