"""Storage and login checks without FastAPI, the database or the network."""
import pytest

from backend.auth import SupabaseAuth
from backend.storage import MAX_IDEAS, MemoryStore, UserDataError


class Resp:
    def __init__(self, code, body): self.status_code, self.body = code, body
    def json(self): return self.body


class FakeHttp:
    def __init__(self): self.calls = 0
    def get(self, url, headers):
        self.calls += 1
        assert url == 'https://p.supabase.co/auth/v1/user' and headers['apikey'] == 'anon'
        return Resp(200, {'id': 'u1'}) if headers['Authorization'] == 'Bearer ' + 'g' * 30 else Resp(401, {})


def test_auth_checks_the_token_once_then_caches():
    http = FakeHttp()
    auth = SupabaseAuth('https://p.supabase.co/', 'anon', client=http)
    assert auth.user_id('Bearer ' + 'g' * 30) == 'u1' and auth.user_id('Bearer ' + 'g' * 30) == 'u1'
    assert http.calls == 1
    assert auth.user_id('Bearer ' + 'x' * 30) is None
    assert auth.user_id(None) is None and auth.user_id('Basic abc') is None and auth.user_id('Bearer short') is None


def test_auth_off_without_settings():
    auth = SupabaseAuth('', '', client=FakeHttp())
    assert not auth.enabled and auth.user_id('Bearer ' + 'g' * 30) is None


def test_auth_survives_supabase_errors():
    class Broken:
        def get(self, *a, **k): raise OSError('down')
    assert SupabaseAuth('https://p.supabase.co', 'anon', client=Broken()).user_id('Bearer ' + 'g' * 30) is None


def test_memory_user_data_limits():
    s = MemoryStore()
    with pytest.raises(UserDataError):
        s.save_idea('u', 'bad id', {})
    with pytest.raises(UserDataError):
        s.save_idea('u', 'i1', {'x': 'y' * 60000})
    for i in range(MAX_IDEAS):
        s.save_idea('u', f'i{i}', {})
    with pytest.raises(UserDataError):
        s.save_idea('u', 'one-more', {})
    s.save_idea('u', 'i0', {'n': 2})  # updating an existing one is fine at the limit
    assert s.list_ideas('u')[0] == {'n': 2, 'id': 'i0'}


def test_conversation_owner_rules():
    s = MemoryStore()
    guest, mine = s.start(), s.start('u1')
    assert s.known(guest) and s.known(guest, 'u2')        # guest conversations: anyone with the id
    assert s.known(mine, 'u1') and not s.known(mine, 'u2') and not s.known(mine)
