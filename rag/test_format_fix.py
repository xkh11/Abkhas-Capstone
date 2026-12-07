import json
import pytest
from generation_v3 import validate
from test_engine import make, MISS
from official_faq import CHECKED
E=[{'id':'GUIDE_LLC_P02','text':'Review and submit the application.'},{'id':'KB10_01','text':'Related service information.'}]
# Reconstructed from screenshot: fenced JSON, raw newlines in answer string.
RAW='```json\n{"status":"answered","answer":"Steps:\n1. Review the application.\n2. Submit it.","evidence_ids":["GUIDE_LLC_P02","KB10_01"]}\n```'
def test_literal_newlines():
    result=validate(RAW,E,'en')
    assert result['status']=='answered'
    assert result['answer']=='Steps:\n1. Review the application.\n2. Submit it.'
    assert result['citation_support_verified'] is False
@pytest.mark.parametrize('raw',[RAW.replace('KB10_01','unknown'),RAW.replace('"GUIDE_LLC_P02","KB10_01"',''),RAW[:-5],RAW+' trailing prose',RAW.replace('"status":"answered"','"status":"insufficient","status":"answered"'),RAW.replace('Steps:','Steps:\x00')])
def test_invalid_still_rejected(raw):
    assert validate(raw,E,'en')['status']=='insufficient'
def test_retry():
    valid=json.dumps({'status':'answered','answer':'Review the application.','evidence_ids':['GUIDE_LLC_P02']})
    e,_,g=make([MISS,'not JSON',valid]);e.faq.today=lambda:CHECKED
    trace={};out=e.answer({'query':'How can I establish a limited liability company in Saudi Arabia?'},trace=trace)
    assert out['status']=='answered' and len(g.calls)==3
    assert trace['attempts'][-1]['retry']=='format'
def test_retry_unknown_id():
    e,_,_=make([MISS,'bad JSON',json.dumps({'status':'answered','answer':'x','evidence_ids':['unknown']})]);e.faq.today=lambda:CHECKED
    assert e.answer({'query':'How can I establish a limited liability company in Saudi Arabia?'})['status']=='insufficient'
