import csv,pytest
from prepare_review import export,build,candidates
from train_lora import load_approved,split_check

def test_pending_block(tmp_path):
    p=tmp_path/'review.csv';export(p)
    with pytest.raises(ValueError,match='20 reviewed'):build(p,tmp_path/'out')

def test_explicit_review_and_split(tmp_path):
    p=tmp_path/'review.csv';export(p)
    with open(p,encoding='utf-8-sig') as f:r=list(csv.DictReader(f))
    for x in r:x.update(decision='approve',reviewer='TEST_FIXTURE_ONLY',approved_answer=x['suggested_answer'],approved_ids=x['suggested_ids'])
    with open(p,'w',encoding='utf-8-sig',newline='') as f:w=csv.DictWriter(f,fieldnames=r[0].keys());w.writeheader();w.writerows(r)
    out=tmp_path/'out';build(p,out);tr=load_approved(out/'train.jsonl');va=load_approved(out/'validation.jsonl');split_check(tr,va)
    import json
    def ids(rows):return {e['id'] for r in rows for e in json.loads(r['messages'][1]['content'])['evidence']}
    assert not ids(tr)&ids(va);assert len(tr)+len(va)==2*len(candidates())
