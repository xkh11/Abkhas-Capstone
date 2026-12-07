import json,pytest
from train_lora import load_approved,split_check,encode
from pathlib import Path

def test_pending_rejected():
    with pytest.raises(ValueError,match='Unapproved'):load_approved(Path(__file__).parent/'pilot_sft.jsonl')
def test_family_overlap():
    with pytest.raises(ValueError,match='overlap'):split_check([{'family_id':'A'}],[{'family_id':'A'}])
def test_pilot_pairs():
    rows=[json.loads(l) for l in (Path(__file__).parent/'pilot_sft.jsonl').read_text().splitlines()]
    assert len(rows)==16 and len({r['family_id'] for r in rows})==8
    for r in rows:
        u=json.loads(r['messages'][1]['content']);a=json.loads(r['messages'][2]['content'])
        if r['variant']=='empty_context':assert not u['evidence'] and a=={'status':'insufficient','answer':'','evidence_ids':[]}
        else:assert set(a['evidence_ids'])<={e['id'] for e in u['evidence']}
class Fake:
    def apply_chat_template(self,m,**kw):return [1,2,3] if len(m)==2 else [1,2,3,4,5]
def test_assistant_only():
    r={'messages':[{}, {}, {}]};assert encode(Fake(),r,5)['labels']==[-100,-100,-100,4,5]
    with pytest.raises(ValueError,match='budget'):encode(Fake(),r,4)
