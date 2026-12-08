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

SDB=[{'id':'SDB_ENTREPRENEURS_FINANCING','text':'مدة السداد حتى 9 سنوات (108 أشهر) بأقساط شهرية مجدولة. فترة السماح حتى 12 شهرًا. الرسوم الإدارية 9%.\nRepayment period up to 9 years. Grace period up to 12 months.'}]
@pytest.mark.parametrize('answer,reason',[
    ('فترة السداد 12 شهر، والمبلغ يوصل 500 ألف.','period_label_mismatch'),  # run 7's S12 slip: the grace period called repayment
    ('The repayment period is 12 months.','period_label_mismatch'),
    ('فترة السماح حتى 12 شهرًا، ومدة السداد حتى 9 سنوات.',None),
    ('مدة السَّداد حتى 9 سنوات.',None),
    ('فترة السماح 6 أشهر.',None),  # a number the evidence never gives is the verifier's job, not this guard's
])
def test_a_period_keeps_the_label_the_evidence_gives_it(answer,reason):
    from grounded_text import period_label_mismatch
    assert period_label_mismatch(answer,SDB)==reason

# «No.» alone passed every check (held-out HO2-07); ZATCA's own answer named a withholding tax.
@pytest.mark.parametrize('answer,reason',[
    ('No.','bare_negative_answer'),
    ('لا.','bare_negative_answer'),
    ('لا، ما يلزمك.','bare_negative_answer'),
    ('No, never.','bare_negative_answer'),
    ('لا، أبخص مساعد إرشادي.',None),  # short, but it gives the reason
    ('No. A non-resident pays withholding tax on dividends paid to them, under the income tax rules.',None),
    ('لا يلزمك التسجيل إذا كانت إيراداتك أقل من 187,500 ريال في 12 شهر.',None),
    ('نعم، التسجيل إلزامي.',None),  # short but not a negative: the verifier checks it against the evidence
])
def test_a_bare_no_must_give_the_rule(answer,reason):
    from grounded_text import bare_negative
    assert bare_negative(answer)==reason

def test_a_bare_no_gets_a_second_try():
    trace={}
    g=Generator(['No.\nSOURCES: 0','No. Non-residents pay withholding tax on dividends paid to them.\nSOURCES: 0','PASS'])
    e=PublicAssistant(Retrieval(),Tok(),g,protocol='text')
    e.answer({'query':'Is there another tax on the same income?'},trace=trace)
    assert [a['reason'] for a in trace['attempts']]==['bare_negative_answer','verified']
