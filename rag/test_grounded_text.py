import pytest
from engine import PublicAssistant
from test_engine import Retrieval,Generator
from test_generation import Tok
from grounded_text import validate,reviewed_guide
from official_faq import CHECKED
E=[{'id':'D04_0006','text':'evidence'}]
@pytest.mark.parametrize('q,lang',[('How can I establish a limited liability company in Saudi Arabia?','en'),('How do I set up an LLC?','en'),('كيف أؤسس شركة ذات مسؤولية محدودة؟','ar'),('خطوات تأسيس شركة ذات مسؤولية محدودة','ar')])
def test_reviewed_guide(q,lang):
    g=Generator([]);r=Retrieval();a=PublicAssistant(r,Tok(),g,protocol='text');trace={}
    result=a.answer({'query':q},trace=trace)
    assert result['status']=='answered' and result['sources'][0]['id']=='GUIDE_LLC_P02'
    assert result['answer_origin']=='reviewed_procedural_guide' and not g.calls and not r.calls
    assert '2025' in result['answer'] and trace['route']=='reviewed_procedural_guide'
@pytest.mark.parametrize('q',['How much does it cost to establish an LLC?','How can I establish an LLC as a foreign investor?','What documents are needed to establish an LLC?','كيف أؤسس شركة ذات مسؤولية محدودة بدون ترخيص؟','How do I close an LLC?'])
def test_scope(q):assert reviewed_guide(q,'en') is None

def test_text_valid():
    r,reason=validate('Use appropriate safeguards.\nSOURCES: D04_0006',E,'en')
    assert r['status']=='answered' and reason=='accepted_ids_only' and not r['citation_support_verified']
@pytest.mark.parametrize('raw',['INSUFFICIENT','Answer','Answer\nSOURCES: unknown','Answer\nSOURCES: D04_0006\nExtra','{bad json}\nSOURCES: D04_0006','INSUFFICIENT\nSOURCES: D04_0006','Answer\x00\nSOURCES: D04_0006'])
def test_text_invalid(raw):assert validate(raw,E,'en')[0]['status']=='insufficient'
def test_text_recovery():
    g=Generator(['Answer without a citation line','Supported partial answer.\nSOURCES: 0','PASS']);a=PublicAssistant(Retrieval(),Tok(),g,protocol='text');trace={}
    result=a.answer({'query':'company registration'},trace=trace)
    assert result['status']=='answered' and result['sources'][0]['id']=='0' and len(g.calls)==3
    assert trace['attempts'][0]['reason']=='missing_citation_line' and result['citation_support_verified']
    assert 'missing_citation_line' in g.calls[1][-1]['content']
def test_no_bypass_unknown_sources():
    g=Generator(['Answer\nSOURCES: x']*3);a=PublicAssistant(Retrieval(),Tok(),g,protocol='text')
    assert a.answer({'query':'company registration'})['status']=='insufficient'


def test_a_saudi_question_asks_for_a_saudi_reply():
    import json
    from grounded_text import reply_style, messages
    assert 'Saudi' in reply_style('وش أفضل مجال أبدأ فيه؟', 'ar')
    assert 'Saudi' in reply_style('هل التوقيع الإلكتروني فرصة كويسة؟', 'ar')
    assert 'Saudi' in reply_style('ابي اعرف كم حد التسجيل', 'ar')
    assert 'Saudi' in reply_style('كم أولوية المحاسبة؟ وليش؟', 'ar')
    assert 'Modern Standard' in reply_style('ما هو حد التسجيل الإلزامي في ضريبة القيمة المضافة؟', 'ar')
    assert 'Modern Standard' in reply_style('كم مدة حفظ الفواتير الإلكترونية؟', 'ar')
    assert reply_style('what is the VAT threshold?', 'en') == 'plain English'
    assert 'Saudi' in json.loads(messages('وش الحد؟', [], 'ar')[1]['content'])['reply_style']
