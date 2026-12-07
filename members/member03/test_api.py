"""Checks the API. Run it with: python test_api.py"""
from fastapi.testclient import TestClient
from api import app

client = TestClient(app)

categories = client.get('/categories').json()
assert len(categories) == 16
assert client.get('/categories/PM').json()['rules']
assert all(client.get(f"/categories/{c['code']}").status_code == 200 for c in categories)  # also the ones with no launch month
assert client.get('/categories/XX').status_code == 404

founder = {'skills': [], 'hours_per_week': 20, 'capital_sar': 100000, 'experience': ['ACC'], 'interests': []}
assert client.post('/recommend', json=founder).json()[0]['code'] == 'ACC'
assert client.post('/recommend', json={**founder, 'hours_per_week': 0}).status_code == 422
assert client.post('/recommend', json={**founder, 'experience': ['XX']}).status_code == 404

first = client.post('/recommend', json=founder).json()[0]
assert abs(sum(first['fit_parts'].values()) - first['fit']) <= 2  # the parts add up to the fit
assert first['evidence'] in ['supported', 'exploratory', 'insufficient']
assert client.get('/skills').json()

idea = client.post('/idea', json={'text': 'نظام فواتير للمطاعم'}).json()
assert len(idea['categories']) == 3 and len(idea['similar']) == 5 and idea['status'] == 'classified'
assert client.post('/idea', json={'text': 'وصفة كيكة الشوكولاتة'}).json()['status'] == 'out_of_scope'
assert client.post('/idea', json={'text': 'تطبيق يساعد الشركات'}).json()['status'] == 'needs_clarification'

from api import WEB
if WEB.exists():  # the old booth interface; in the abkhas repo the site is served by backend/main.py
    assert client.get('/').status_code == 200
    assert client.get('/app.js').status_code == 200

print('api checks passed')
