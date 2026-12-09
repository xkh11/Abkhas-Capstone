from pathlib import Path
from datetime import date
from official_faq import OfficialFAQ,CHECKED
from test_engine import make
import pytest
@pytest.fixture
def faq():return OfficialFAQ(today=lambda:CHECKED)
def test_all_aliases(faq):
    assert len(faq.index)==107
    for q,r in faq.index.items():
        a=faq.answer(q);assert a['sources'][0]['id']==r['id'];assert a['answer'] in (r['ar'],r['en'])
def test_bilingual(faq):
    assert faq.answer('وش برنامج كفالة','en')['answer'].startswith('Kafalah')
def test_no_unverified_amount(faq):
    assert faq.answer('كم يعطيني برنامج كفالة') is None
    assert faq.answer('How much funding can I get from Kafalah') is None
def test_compound_query(faq):assert faq.answer('وش برنامج كفالة وهل أنا مؤهل') is None
def test_expiry():assert OfficialFAQ(today=lambda:date(2027,2,1)).answer('وش برنامج كفالة') is None
def test_integration():
    e,r,g=make([]);e.faq.today=lambda:CHECKED
    assert e.answer({'query':'وش برنامج كفالة'})['answer_origin']=='curated_faq';assert not r.calls and not g.calls
    assert e.answer({'query':'وش برنامج كفالة','project_snapshot':{'secret':'x'}})['status']=='forbidden'
def test_unrelated(faq):assert faq.answer('كيف أسوي كبسة') is None
def test_source_https(faq):assert all(r['url'].startswith('https://') for r in faq.index.values())

@pytest.mark.parametrize('protocol', ['text', 'json'])
@pytest.mark.parametrize('query,amounts', [
    ('What is the mandatory VAT registration threshold in Saudi Arabia?', {'375,000'}),
    ('What is the voluntary VAT registration threshold in Saudi Arabia?', {'187,500'}),
    ('At what annual turnover is VAT registration compulsory?', {'375,000'}),
    ('كم حد التسجيل الاختياري في ضريبة القيمة المضافة؟', {'187,500'}),
    ('كم حد التسجيل في ضريبة القيمة المضافة؟', {'375,000', '187,500'}),
])
def test_vat_threshold_answers_without_generation(protocol, query, amounts):
    assistant, retriever, generator = make([])
    assistant.protocol = protocol
    assistant.faq.today = lambda: CHECKED
    result = assistant.answer({'query': query})
    assert result['status'] == 'answered'
    assert result['answer_origin'] == 'curated_faq'
    assert {amount for amount in ('375,000', '187,500') if amount in result['answer']} == amounts
    assert result['sources'][0]['url'].startswith('https://zatca.gov.sa/')
    assert not retriever.calls and not generator.calls

@pytest.mark.parametrize('protocol', ['text', 'json'])
def test_project_ip_uses_official_source_without_tax_retrieval(protocol):
    assistant, retriever, generator = make([])
    assistant.protocol = protocol
    assistant.faq.today = lambda: CHECKED
    result = assistant.answer({'query': 'كيف اخذ ملكية فكريه على المشروع؟'})
    assert result['status'] == 'answered'
    assert result['sources'][0]['id'] == 'SAIP_PROJECT_IP'
    assert 'براءة' in result['answer']
    assert not retriever.calls and not generator.calls
    if protocol == 'text':
        generator.outputs = iter(['INSUFFICIENT: رسوم الاعتراض على براءة الاختراع'])
    result = assistant.answer({'query': 'كم رسوم اعتراض على قرار براءة اختراع؟'})
    assert result['status'] == 'insufficient' and not any(c.isdigit() for c in result['answer'])

@pytest.mark.parametrize('query', [
    'كيف اخذ ملكية فكريه على اسم المشروع؟',
    'كيف آخذ ملكية فكرية على اسم المشروع؟',
    'كيف أحمي اسم مشروعي؟',
    'How do I trademark my business name?',
])
def test_project_name_uses_trademark_guidance(query):
    assistant, retriever, generator = make([])
    assistant.faq.today = lambda: CHECKED
    result = assistant.answer({'query': query})
    assert result['status'] == 'answered'
    assert result['sources'][0]['id'] == 'SAIP_TRADEMARK_NAME'
    assert not retriever.calls and not generator.calls

@pytest.mark.parametrize('protocol', ['text', 'json'])
def test_launch_readiness_stays_out_of_invoice_evidence(protocol):
    assistant, retriever, generator = make([])
    assistant.protocol = protocol
    assistant.faq.today = lambda: CHECKED
    result = assistant.answer({'query': 'كيف اعرف اذا فكرتي جاهزه للاطلاق؟'})
    assert result['status'] == 'answered'
    assert result['sources'][0]['id'] == 'MONSHAAT_LAUNCH_READINESS'
    assert 'إطلاق محدود' in result['answer']
    assert not retriever.calls and not generator.calls
    if protocol == 'json':
        assert assistant.answer({'query': 'هل منتجي فعلا جاهز للإطلاق؟'})['answer_origin'] == 'reviewed_topic'
    else:
        generator.outputs = iter(['GENERAL: Run a limited launch first.'])
        trace = {}
        assistant.answer({'query': 'هل منتجي فعلا جاهز للإطلاق؟'}, trace=trace)
        assert trace['attempts'][0]['evidence_ids'][0] == 'MONSHAAT_LAUNCH_READINESS'

def test_sdb_card_from_official_page():
    import json
    rows={r['id']:r for r in json.load(open(Path(__file__).with_name('official_faq.json'),encoding='utf-8'))}
    r=rows['SDB_ENTREPRENEURS_FINANCING']
    assert r['url'].startswith('https://www.sdb.gov.sa/') and r['checked_on']=='2026-12-07'
    assert all(x in r['ar'] and x in r['en'] for x in ('50,000','500,000','9%','2%'))

def test_each_card_keeps_its_own_checked_date():
    from curated_search import CuratedSearch
    assert CuratedSearch().card('SDB_ENTREPRENEURS_FINANCING')['checked_on'] == '2026-12-07'
