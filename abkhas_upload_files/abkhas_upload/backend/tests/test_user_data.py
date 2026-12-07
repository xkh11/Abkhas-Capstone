"""Projects and saved categories per logged-in user, and conversations linked to the user."""
import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.storage import MemoryStore
from backend.tests.test_api import FakeAssistant, FakeRecommender

A, B = {'Authorization': 'Bearer ' + 'a' * 40}, {'Authorization': 'Bearer ' + 'b' * 40}


class FakeAuth:
    enabled = True
    users = {'a' * 40: 'user-a', 'b' * 40: 'user-b'}

    def user_id(self, authorization):
        return self.users.get((authorization or '')[7:])


@pytest.fixture
def client():
    store = MemoryStore()
    app = create_app(FakeAssistant(), FakeRecommender(), store, environ={}, rate_per_min=100, auth=FakeAuth())
    return TestClient(app), store


def test_login_is_required(client):
    c, _ = client
    assert c.get('/api/me/ideas').status_code == 401
    assert c.put('/api/me/ideas/idea-1', json={'name': 'x'}).status_code == 401
    assert c.get('/api/me/ideas', headers={'Authorization': 'Bearer ' + 'z' * 40}).status_code == 401


def test_each_user_sees_only_their_projects(client):
    c, _ = client
    assert c.put('/api/me/ideas/idea-1', json={'name': 'منصة', 'id': 'ignored'}, headers=A).json()['id'] == 'idea-1'
    c.put('/api/me/ideas/idea-2', json={'name': 'ثانية'}, headers=A)
    mine = c.get('/api/me/ideas', headers=A).json()['ideas']
    assert [i['id'] for i in mine] == ['idea-2', 'idea-1']  # newest first
    assert c.get('/api/me/ideas', headers=B).json()['ideas'] == []
    assert c.delete('/api/me/ideas/idea-1', headers=B).json()['deleted'] is False  # B cannot delete A's project
    assert c.delete('/api/me/ideas/idea-1', headers=A).json()['deleted'] is True


def test_saving_again_updates_the_project(client):
    c, _ = client
    c.put('/api/me/ideas/idea-1', json={'status': 'draft'}, headers=A)
    c.put('/api/me/ideas/idea-1', json={'status': 'done'}, headers=A)
    assert c.get('/api/me/ideas', headers=A).json()['ideas'] == [{'status': 'done', 'id': 'idea-1'}]


@pytest.mark.parametrize('idea_id,body', [('bad id!', {'x': 1}), ('idea-1', {'x': 'y' * 60000})])
def test_bad_projects_are_rejected(client, idea_id, body):
    assert client[0].put(f'/api/me/ideas/{idea_id}', json=body, headers=A).status_code in (404, 422)


def test_saved_categories(client):
    c, _ = client
    assert c.put('/api/me/saved', json={'codes': ['PM', 'PM']}, headers=A).json() == {'codes': ['PM']}
    assert c.get('/api/me/saved', headers=A).json() == {'codes': ['PM']}
    assert c.put('/api/me/saved', json={'codes': ['XX']}, headers=A).status_code == 404


def test_user_routes_are_off_without_login():
    c = TestClient(create_app(FakeAssistant(), FakeRecommender(), MemoryStore(), environ={}, rate_per_min=100))
    assert c.get('/api/me/ideas', headers=A).status_code == 503
    assert c.get('/api/health').json()['user_data'] is False


def test_conversation_is_linked_to_the_user(client):
    c, store = client
    cid = c.post('/api/assistant', json={'question': 'سؤال'}, headers=A).json()['conversation_id']
    assert store.owner(cid) == 'user-a'
    # another user cannot continue it: they get a new conversation
    other = c.post('/api/assistant', json={'question': 'سؤال', 'conversation_id': cid}, headers=B).json()['conversation_id']
    assert other != cid
    assert c.post('/api/assistant', json={'question': 'تابع', 'conversation_id': cid}, headers=A).json()['conversation_id'] == cid
    guest = c.post('/api/assistant', json={'question': 'سؤال'}).json()['conversation_id']
    assert store.owner(guest) is None
