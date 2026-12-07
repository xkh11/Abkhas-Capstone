"""The team's model results as evidence for Shaheen (model_cards.json, built by build_model_cards.py)."""
import json
from datetime import date
from pathlib import Path

import pytest

from curated_search import CuratedSearch
from engine import PublicAssistant, alias_pattern, model_question
from grounded_text import messages, weak_evidence_unsaid
from response_policy import BUSINESS
from test_engine import Retrieval, Generator
from test_generation import Tok

ROOT = Path(__file__).resolve().parent
CARDS = json.loads((ROOT / 'model_cards.json').read_text(encoding='utf-8'))
MEMBERS = ROOT.parent / 'members' / 'member03'


def search():
    return CuratedSearch(ROOT / 'model_cards.json', evidence_type='abkhas_model_result', expires=False)


def test_cards_cover_all_16_categories_and_say_they_are_estimates():
    ids = [c['id'] for c in CARDS]
    assert len(ids) == len(set(ids)) == 19
    assert {'MODEL_RANKING', 'MODEL_METHOD', 'SITE_GUIDE'} <= set(ids)
    assert sum(i.startswith('MODEL_') for i in ids) == 18  # ranking, method and 16 categories
    for c in CARDS:
        assert c['evidence_type'] == 'abkhas_model_result'
        if c['id'] != 'SITE_GUIDE':
            assert 'ليست أرقامًا رسمية' in c['ar'] and 'not official figures' in c['en']


@pytest.mark.skipif(not MEMBERS.exists(), reason='only in the full repo, next to members/')
def test_cards_match_the_members_latest_outputs():
    """Fails when a member updated their outputs and nobody ran: python rag/build_model_cards.py"""
    from build_model_cards import build, strip_dates
    assert strip_dates(build()) == strip_dates(CARDS)


@pytest.mark.parametrize('question,card', [
    ('وش أفضل مجال أبدأ فيه؟', 'MODEL_RANKING'),
    ('كم أولوية المحاسبة والفوترة؟', 'MODEL_ACC'),
    ('هل الأمن السيبراني فرصة كويسة؟', 'MODEL_SEC'),
    ('وش أفضل شهر لإطلاق نظام موارد بشرية ورواتب؟', 'MODEL_HR'),
    ('كيف تحسبون مؤشر الأولوية؟', 'MODEL_METHOD'),
    ('وين ألقى المتطلبات في الموقع؟', 'SITE_GUIDE'),
    ('which category should I start in?', 'MODEL_RANKING'),
    ('Which category has the highest localization priority?', 'MODEL_RANKING'),
    ('وش أعلى مجال في أولوية التوطين؟', 'MODEL_RANKING'),
])
def test_questions_find_their_card(question, card):
    s = search()
    assert model_question(question, alias_pattern(s.rows))
    assert card in [x['id'] for x in s.search(question, 2, min_score=.3)]  # as the engine searches


@pytest.mark.parametrize('question', [
    'كم حد التسجيل الإلزامي في ضريبة القيمة المضافة؟', 'كم مدة التخزين المطلوبة للفواتير الإلكترونية؟',
    'متى تبدأ المرحلة الثانية من الفوترة الإلكترونية؟', 'كيف أسجل في التأمينات الاجتماعية؟', 'وش شروط تمويل بنك التنمية الاجتماعية؟',
    'هل أحتاج سجل تجاري لمتجر إلكتروني؟', 'what is the VAT registration threshold?', 'نقل البيانات الشخصية خارج المملكة',
])
def test_regulation_questions_keep_the_model_cards_out(question):
    """Otherwise the cards would take evidence space from the official sources."""
    assert not model_question(question, alias_pattern(search().rows))


@pytest.mark.parametrize('question', ['عندي فكرة برنامج محاسبي', 'وش وضع الموارد البشرية', 'ابي اسوي نظام كاشير', 'بالمحاسبة كم الأولوية'])
def test_a_named_category_opens_the_gate(question):
    assert model_question(question, alias_pattern(search().rows))


def test_model_cards_never_expire_but_official_cards_do():
    later = lambda: date(2030, 1, 1)
    assert CuratedSearch(ROOT / 'model_cards.json', today=later, expires=False).search('وش أفضل مجال أبدأ فيه؟')
    assert CuratedSearch(today=later).search('هل السجل التجاري يحتاج تجديد') == []


def test_category_questions_count_as_business():
    assert BUSINESS.search('وش أفضل مجال أبدأ فيه؟') and BUSINESS.search('which category has the highest priority?')


def test_shaheen_answers_from_a_model_card_and_cites_it():
    g = Generator(['حسب تحليل أبخص، المحاسبة والفوترة من أعلى المجالات أولوية.\nSOURCES: MODEL_ACC', 'PASS'])
    r = PublicAssistant(Retrieval(), Tok(), g, protocol='text').answer({'query': 'كم أولوية المحاسبة والفوترة؟'})
    assert r['status'] == 'answered' and [s['id'] for s in r['sources']] == ['MODEL_ACC']
    assert r['sources'][0]['evidence_type'] == 'abkhas_model_result'
    sent = json.loads(g.calls[0][1]['content'])['evidence']
    assert any(x['id'] == 'MODEL_ACC' and x['evidence_type'] == 'abkhas_model_result' for x in sent)


def test_the_model_sees_which_evidence_is_an_estimate():
    ev = [{'id': 'MODEL_PM', 'text': 'x', 'title': 't', 'evidence_type': 'abkhas_model_result'}]
    assert json.loads(messages('q', ev, 'ar')[1]['content'])['evidence'][0]['evidence_type'] == 'abkhas_model_result'
    assert 'abkhas_model_result' in messages('q', ev, 'ar')[0]['content']


def card_evidence(id):
    c = next(c for c in CARDS if c['id'] == id)
    return {'id': id, 'text': c['ar'] + '\n' + c['en'], 'evidence_type': 'abkhas_model_result'}


def test_a_weak_category_answer_must_say_its_evidence_is_limited():
    weak = next(c['id'] for c in CARDS if c['id'] not in ('MODEL_RANKING', 'MODEL_METHOD') and 'كفاية البيانات: قليلة' in c['ar'])
    strong = next(c['id'] for c in CARDS if 'كفاية البيانات: كافية' in c['ar'] and 'غير متوفر' not in c['ar'])
    assert weak_evidence_unsaid('فرصة ممتازة حسب تحليل أبخص.', [card_evidence(weak)]) == 'weak_evidence_not_mentioned'
    assert weak_evidence_unsaid('فرصة جيدة، بس أدلتها قليلة فالرقم تقريبي.', [card_evidence(weak)]) is None
    assert weak_evidence_unsaid('فرصة جيدة حسب تحليل أبخص.', [card_evidence(strong)]) is None


def test_shaheen_retries_until_the_weak_evidence_is_said():
    weak = next(c for c in CARDS if c['id'] not in ('MODEL_RANKING', 'MODEL_METHOD') and 'كفاية البيانات: قليلة' in c['ar'])
    name = weak['title'].split(': ')[1].split(' (')[0]
    g = Generator([f'فرصة ممتازة.\nSOURCES: {weak["id"]}', f'فرصة جيدة، لكن أدلتها قليلة.\nSOURCES: {weak["id"]}', 'PASS'])
    trace = {}
    r = PublicAssistant(Retrieval(), Tok(), g, protocol='text').answer({'query': f'هل {name} فرصة كويسة؟'}, trace=trace)
    assert r['status'] == 'answered' and 'قليلة' in r['answer']
    assert trace['attempts'][0]['reason'] == 'weak_evidence_not_mentioned' and 'weak or exploratory' in g.calls[1][-1]['content']


def test_egyptian_words_become_saudi():
    g = Generator(['GENERAL: المجال ده فيه فرص كتير، بس مش سهل وتحتاج خطة كده.'])
    r = PublicAssistant(Retrieval(), Tok(), g, protocol='text').answer({'query': 'وش رايك ابدأ مشروع تقني؟'})
    assert 'المجال هذا فيه فرص كثير، بس مو سهل وتحتاج خطة كذا.' in r['answer']
    assert 'Saudi' in json.loads(g.calls[0][1]['content'])['reply_style'] and 'Egyptian' in json.loads(g.calls[0][1]['content'])['reply_style']


def test_the_old_zatca_name_gets_todays_name_once():
    from engine import current_names
    old='الهيئة العامة للزكاة والدخل'
    out=current_names(f'قرار {old} رقم 1، وتطبقه {old}.')
    assert out.count('هيئة الزكاة والضريبة والجمارك')==1 and out.count(old)==2
    assert current_names('تطبقه هيئة الزكاة والضريبة والجمارك.')=='تطبقه هيئة الزكاة والضريبة والجمارك.'


def test_a_slow_query_embedding_is_tried_once_then_skipped(tmp_path):
    import pytest
    from dense import Embedder
    e=Embedder('http://localhost:9','k',cache=tmp_path/'none.npz');calls=[]
    def slow(texts,timeout=None,tries=3):
        calls.append((timeout,tries));raise TimeoutError
    e._call=slow
    for _ in range(3):
        with pytest.raises(TimeoutError):e.query('سؤال')
    assert calls==[(8,1)]
