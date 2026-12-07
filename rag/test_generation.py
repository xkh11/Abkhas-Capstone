import json
from generation_v3 import pack,validate,messages
class Tok:
    # Counts like api_llm.ApproxTokenizer (about 2.5 characters a token), so a longer prompt does not squeeze the evidence out of tests.
    def apply_chat_template(self,m,**kw):return [0]*(len(' '.join(x['content'] for x in m))*2//5)
E=[{'id':'a','text':'evidence text','url':'https://example.org'},{'id':'b','text':'other text'}]
def test_pack():assert pack(Tok(),'q',E,'en',10000)==E
def test_budget():assert pack(Tok(),'q',E,'en',1)==[]
def test_duplicate():assert pack(Tok(),'q',E+E,'en',10000)==E
def test_no_truncate():assert pack(Tok(),'q',[{'id':'a','text':'x'*10000},E[1]],'en',2000)==[E[1]]
def test_valid():assert validate(json.dumps({'status':'answered','answer':'answer','evidence_ids':['a']}),E,'en')['sources']==[{'id':'a','url':'https://example.org'}]
def test_bad_id():assert validate('{"status":"answered","answer":"x","evidence_ids":["z"]}',E,'ar')['status']=='insufficient'
def test_malformed():assert validate('bad',E,'en')['status']=='insufficient'
def test_empty():assert validate('{"status":"answered","answer":"x","evidence_ids":[]}',E,'en')['status']=='insufficient'
def test_no_semantic_claim():assert validate('{"status":"answered","answer":"x","evidence_ids":["a"]}',E,'en')['citation_support_verified'] is False
