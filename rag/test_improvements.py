import json
from query_bridge import variants,llc_setup
from supplemental_evidence import search
from generation_v3 import validate,validation_reason
from test_engine import make,MISS
from official_faq import CHECKED

def test_bridge_paraphrases():
    for q in ['What are the requirements for transferring personal data outside Saudi Arabia?', 'What safeguards apply to personal data transfers abroad?', 'Do I need a risk assessment for transferring personal information overseas?']:
        assert variants(q) and 'نقل البيانات الشخصية خارج المملكة' in variants(q)[0]
    assert not variants('How can I establish a limited liability company in Saudi Arabia?')
    assert not variants('What is personal data protection?')

def test_guide_scope():
    assert search('How can I establish a limited liability company in Saudi Arabia?')[0]['page']==2
    assert llc_setup('كيف أؤسس شركة ذات مسؤولية محدودة؟')
    assert not search('What is the cost of establishing an LLC?')
    assert not search('كم رسوم تأسيس شركة ذات مسؤولية محدودة؟')
    assert not search('How to close an LLC?')

def test_guide_passed_to_generator():
    e,r,g=make([json.dumps({'status':'answered','answer':'Example','evidence_ids':['GUIDE_LLC_P02']})]);e.faq.today=lambda:CHECKED
    trace={};out=e.answer({'query':'How can I establish a limited liability company in Saudi Arabia?'},trace=trace)
    assert out['status']=='answered' and out['sources'][0]['page']==2
    assert trace['attempts'][0]['evidence_ids']==['GUIDE_LLC_P02']
    assert trace['attempts'][0]['reason']=='accepted_ids_only'

def test_parser_diagnostics():
    ev=[{'id':'x','text':'evidence'}];raw='{"status":"answered","answer":"example","evidence_ids":["x"]}'
    assert validate('```json\n'+raw+'\n```',ev,'en')['status']=='answered'
    assert validation_reason(raw.replace('"x"','"bad"'),ev)=='unknown_evidence_id'
    assert validation_reason('junk',ev)=='malformed_json'
    assert validation_reason(MISS,ev)=='model_declared_insufficient'
    assert validation_reason('[]',ev)=='invalid_schema'

def test_trace_does_not_change_response():
    e,_,_=make([MISS,MISS]);trace={};out=e.answer({'query':'company registration'},trace=trace)
    assert out['status']=='insufficient' and 'diagnostics' not in out
    assert [a['reason'] for a in trace['attempts']]==['model_declared_insufficient']*2
