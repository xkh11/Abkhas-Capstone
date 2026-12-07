from official_faq import OfficialFAQ,CHECKED
from test_engine import make

def test_fees_scope():
    f=OfficialFAQ(today=lambda:CHECKED); a=f.answer('كم رسوم تأسيس شركة ذات مسؤولية محدودة'); assert '1200' in a['answer'] and '500' in a['answer'] and '15%' in a['answer'] and 'ليست إجمالي' in a['answer']
    assert f.answer('كم تكلفة مشروعي بالكامل') is None

def test_incorporation_conditional():
    f=OfficialFAQ(today=lambda:CHECKED); assert 'إذا' in f.answer('هل تأسيس شركة ذات مسؤولية محدودة يتطلب موافقة البنك المركزي')['answer']; assert f.answer('هل مشروعي يحتاج ترخيص البنك المركزي') is None

def test_personalized_not_direct():
    f=OfficialFAQ(today=lambda:CHECKED); assert f.answer('كم رسوم تأسيس شركة ذات مسؤولية محدودة وهل أنا مؤهل') is None

def test_new_route():
    e,r,g=make([]); e.faq.today=lambda:CHECKED; assert e.answer({'query':'Can one person establish an LLC'})['sources'][0]['id']=='KB10_01'; assert not r.calls and not g.calls

def test_auxiliary_only_evidence():
    from test_engine import MISS,answer
    e,r,g=make([MISS,MISS]); e.faq.today=lambda:CHECKED; e.curated_search.today=lambda:CHECKED
    result=e.answer({'query':'How much does the commercial registration and publication cost for an LLC?'})
    assert result['status']=='insufficient' and len(g.calls)==2
    assert 'KB10_02' not in g.calls[0][-1]['content'] and 'KB10_02' in g.calls[1][-1]['content']

def test_auxiliary_expiry():
    from datetime import date
    from curated_search import CuratedSearch
    assert CuratedSearch(today=lambda:date(2027,2,1)).search('What is Kafalah')==[]
