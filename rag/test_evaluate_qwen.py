import json
from types import SimpleNamespace
from evaluate_qwen import evaluate
class Tokenizer:
    def apply_chat_template(self,m,**kw):return list(range(20))
class Retriever:
    ch=SimpleNamespace(itertuples=lambda:[SimpleNamespace(chunk_id='D1',original_text='Public evidence',title='Title',source_url='https://example.org',page_start=1,legal_status='public')])
    def search(self,q,k):return [dict(id='D1',text='Public evidence',title='Title',url='https://example.org')]
def test_evaluation_records_human_fields():
    rows=[dict(qid='q1',language='en',question='What is the business requirement?',gold='D1',answerable='1',reference_answer='Expected')]
    def generate(m):return json.dumps(dict(status='answered',answer='Example',evidence_ids=['D1']))
    out=list(evaluate(rows,Retriever(),Tokenizer(),generate))
    assert {x['mode'] for x in out}=={'retrieved','oracle'}
    assert all(x['human_correctness']=='' and x['status']=='answered' for x in out)
