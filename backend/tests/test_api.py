import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.storage import MemoryStore

SCORES = {'PM': {'priority': 66, 'level': 'high', 'evidence': 'exploratory', 'low_data': True, 'weak': False, 'saudi_products': 10,
                 'gap': 0.18, 'pain': 0.22, 'demand': 1.0, 'regulatory': 0.4,
                 'rel': {'gap': 0.25, 'pain': 1.0, 'demand': 1.0, 'regulatory': 0.25},
                 'low': {'gap': False, 'pain': True, 'demand': False, 'regulatory': False}}}


class FakeAssistant:
    state = 'ready'

    def __init__(self):
        self.calls = []

    def ask(self, question, history, role='shaheen', project=None, wait=120):
        self.calls.append((question, history))
        self.last = (role, project)
        return {'status': 'answered', 'answer': f'answer {len(self.calls)}', 'sources': [{'id': 'S1', 'title': 'T', 'url': 'https://x.gov.sa'}]}


class FakeRecommender:
    names = {'PM': 'إدارة المشاريع'}
    skills = ['backend']

    def scores(self): return SCORES
    def details(self, code): return {'complaints': [], 'launch_month': [3], 'rules': []}
    def classify(self, text): return {'status': 'classified', 'category': 'PM', 'confidence': 0.8, 'categories': [], 'similar': []}
    def recommend(self, founder): return [{'code': 'PM', 'mine': 'PM' in founder['interests']}]


@pytest.fixture
def setup():
    assistant, store = FakeAssistant(), MemoryStore()
    client = TestClient(create_app(assistant, FakeRecommender(), store, environ={'SUPABASE_URL': 'https://p.supabase.co', 'SUPABASE_ANON_KEY': 'anon'}, rate_per_min=100))
    return client, assistant, store


def test_health(setup):
    client, _, _ = setup
    assert client.get('/api/health').json() == {'ok': True, 'assistant': 'ready', 'rag_loaded': True, 'storage': 'memory'}


def test_follow_up_gets_the_earlier_messages(setup):
    client, assistant, _ = setup
    first = client.post('/api/assistant', json={'question': 'كم حد التسجيل الإلزامي؟'}).json()
    assert first['status'] == 'answered' and first['sources'][0]['id'] == 'S1' and first['role'] == 'shaheen'
    client.post('/api/assistant', json={'question': 'طيب والاختياري؟', 'conversation_id': first['conversation_id']})
    assert assistant.calls[0][1] == []
    assert assistant.calls[1][1] == [{'role': 'user', 'content': 'كم حد التسجيل الإلزامي؟'}, {'role': 'assistant', 'content': 'answer 1'}]


def test_an_unknown_conversation_id_starts_a_new_one(setup):
    client, assistant, _ = setup
    r = client.post('/api/assistant', json={'question': 'سؤال', 'conversation_id': 'not-a-real-id'}).json()
    assert r['conversation_id'] != 'not-a-real-id' and assistant.calls[0][1] == []


def test_only_the_last_four_messages_are_sent(setup):
    client, assistant, _ = setup
    cid = None
    for i in range(4):
        cid = client.post('/api/assistant', json={'question': f'q{i}', 'conversation_id': cid}).json()['conversation_id']
    assert len(assistant.calls[-1][1]) == 4 and assistant.calls[-1][1][-1] == {'role': 'assistant', 'content': 'answer 3'}


def test_assistant_not_ready_is_unavailable_not_a_crash(setup):
    client, assistant, _ = setup
    assistant.state = 'loading'
    r = client.post('/api/assistant', json={'question': 'سؤال'})
    assert r.status_code == 503 and r.json()['status'] == 'unavailable' and r.json()['answer'] == ''


def test_engine_error_is_unavailable(setup):
    client, assistant, _ = setup
    assistant.ask = lambda *a, **k: (_ for _ in ()).throw(RuntimeError('boom'))
    r = client.post('/api/assistant', json={'question': 'سؤال'})
    assert r.status_code == 500 and r.json()['status'] == 'unavailable'


def test_busy_engine_is_unavailable(setup):
    client, assistant, _ = setup
    assistant.ask = lambda *a, **k: None
    assert client.post('/api/assistant', json={'question': 'سؤال'}).json()['reason'] == 'busy'


def test_rate_limit():
    client = TestClient(create_app(FakeAssistant(), FakeRecommender(), MemoryStore(), environ={}, rate_per_min=2))
    codes = [client.post('/api/assistant', json={'question': 'q'}).status_code for _ in range(3)]
    assert codes == [200, 200, 429]


@pytest.mark.parametrize('body', [{'question': ''}, {'question': 'x' * 1001}, {'question': 'q', 'role': 'admin'}])
def test_bad_questions_are_rejected(setup, body):
    client, assistant, _ = setup
    assert client.post('/api/assistant', json=body).status_code == 422 and assistant.calls == []


def test_recommender_routes(setup):
    client, _, _ = setup
    assert client.get('/api/categories').json()['PM']['priority'] == 66
    assert client.post('/api/analyze', json={'category': 'PM', 'name': 'x'}).json()['priority'] == 66
    assert client.post('/api/classify', json={'text': 'نظام لإدارة المشاريع'}).json()['category'] == 'PM'
    assert client.get('/api/categories/PM').json()['launch_month'] == [3]
    assert client.post('/api/recommend', json={'interests': ['PM']}).json()[0]['mine'] is True


@pytest.mark.parametrize('call', [lambda c: c.get('/api/categories/XX'), lambda c: c.post('/api/analyze', json={'category': 'XX'}),
                                  lambda c: c.post('/api/recommend', json={'interests': ['XX']})])
def test_unknown_category_is_404(setup, call):
    assert call(setup[0]).status_code == 404


def test_unknown_skill_is_422(setup):
    assert setup[0].post('/api/recommend', json={'skills': ['magic']}).status_code == 422


def test_config_has_only_public_values(setup):
    body = setup[0].get('/config.js').text
    assert body.startswith('window.ABKHAS_CONFIG') and 'https://p.supabase.co' in body and 'anon' in body
    assert 'OPENROUTER' not in body and 'DATABASE' not in body


def test_site_is_served(setup):
    client = setup[0]
    assert client.get('/').status_code == 200 and 'config.js' in client.get('/').text
    assert client.get('/js/app.js').status_code == 200


def test_site_files_are_rechecked_so_updates_show(setup):
    client = setup[0]
    for path in ['/', '/js/app.js', '/css/styles.css', '/js/pages/market.js']:
        assert client.get(path).headers['cache-control'] == 'no-cache'
    assert client.get('/config.js').headers['cache-control'] == 'no-store'  # its own header stays


def test_memory_store_keeps_order_and_limits():
    s = MemoryStore(conversations=2, messages=3)
    a = s.start()
    for i in range(5):
        s.add(a, 'user', str(i))
    assert [m['content'] for m in s.recent(a, 10)] == ['2', '3', '4']
    s.start(); s.start()
    assert not s.known(a)  # the oldest conversation was dropped


def test_hur_passes_the_idea_on_and_shaheen_does_not(setup):
    client, assistant, _ = setup
    idea = {'category': 'PM', 'stage': 'فكرة'}
    client.post('/api/assistant', json={'question': 'حلل فكرتي', 'role': 'hur', 'context': idea})
    assert assistant.last == ('hur', idea)
    client.post('/api/assistant', json={'question': 'كم حد التسجيل؟', 'context': idea})
    assert assistant.last[0] == 'shaheen'


@pytest.mark.parametrize('context', [{'desc': 'ا' * 5000}, {f'k{i}': 1 for i in range(31)}])
def test_a_huge_context_is_rejected(setup, context):
    client, assistant, _ = setup
    r = client.post('/api/assistant', json={'question': 'حلل فكرتي', 'role': 'hur', 'context': context})
    assert r.status_code == 422 and assistant.calls == []


# Exhibition mode (ABKHAS_EXHIBITION=1): one laptop, many visitors.
def exhibition(clock=None, **env):
    assistant = FakeAssistant()
    app = create_app(assistant, FakeRecommender(), None, environ={'ABKHAS_EXHIBITION': '1', 'DATABASE_URL': 'postgresql://never-used', **env},
                     **({'clock': clock} if clock else {}))
    return TestClient(app), assistant


def test_exhibition_keeps_conversations_in_memory_only():
    client, _ = exhibition()
    health = client.get('/api/health').json()
    assert health['storage'] == 'memory' and 'exhibition' in health['storage_note']


def test_exhibition_lets_one_laptop_ask_more_than_eight_a_minute():
    client, _ = exhibition()
    assert {client.post('/api/assistant', json={'question': 'q'}).status_code for _ in range(12)} == {200}


def test_the_rate_can_be_set_without_touching_the_code():
    client, _ = exhibition(ABKHAS_RATE_PER_MIN='2')
    assert [client.post('/api/assistant', json={'question': 'q'}).status_code for _ in range(3)] == [200, 200, 429]


def test_exhibition_starts_a_new_conversation_after_three_idle_minutes():
    t = [1000.0]
    client, assistant = exhibition(clock=lambda: t[0])
    cid = client.post('/api/assistant', json={'question': 'كم حد التسجيل الإلزامي؟'}).json()['conversation_id']
    t[0] += 60
    assert client.post('/api/assistant', json={'question': 'طيب والاختياري؟', 'conversation_id': cid}).json()['conversation_id'] == cid
    assert len(assistant.calls[1][1]) == 2  # a minute later it is still the same visitor
    t[0] += 181
    later = client.post('/api/assistant', json={'question': 'طيب وكم الرسوم؟', 'conversation_id': cid}).json()
    assert later['conversation_id'] != cid and assistant.calls[2][1] == []


def test_outside_exhibition_a_conversation_never_times_out(setup):
    client, assistant, _ = setup
    cid = client.post('/api/assistant', json={'question': 'q1'}).json()['conversation_id']
    assert client.post('/api/assistant', json={'question': 'q2', 'conversation_id': cid}).json()['conversation_id'] == cid


def test_a_database_failure_costs_the_memory_not_the_answer():
    class BrokenStore(MemoryStore):
        kind = 'supabase'
        def _down(self, *a, **k): raise OSError('connection refused')
        known = start = add = recent = _down
    client = TestClient(create_app(FakeAssistant(), FakeRecommender(), BrokenStore(), environ={}, rate_per_min=100))
    r = client.post('/api/assistant', json={'question': 'سؤال', 'conversation_id': '6f1c2b1e-0000-4000-8000-000000000000'})
    assert r.status_code == 200 and r.json()['status'] == 'answered' and r.json()['conversation_id'] is None


def test_signup_is_not_blocked_when_the_email_check_has_no_database(setup):
    client, _, _ = setup
    r = client.post('/api/auth/email-availability', json={'email': 'a@b.co'})
    assert r.status_code == 200 and r.json() == {'available': True}
