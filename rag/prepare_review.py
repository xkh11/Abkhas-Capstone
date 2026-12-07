"""Public-source review workflow. No approval is inferred or automatic."""
import argparse,csv,json,hashlib,copy
from pathlib import Path
ROOT=Path(__file__).parent

def load(path):return [json.loads(l) for l in Path(path).read_text().splitlines() if l.strip()]
def candidates():
    rows={r['family_id']:r for r in load(ROOT/'draft_sft.jsonl')}
    for r in load(ROOT/'pilot_sft.jsonl'):
        if r['variant']=='supported':rows[r['family_id']]=r
    return rows

def digest(r):return hashlib.sha256(json.dumps(r['messages'],ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def export(path):
    with open(path,'w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=['family_id','digest','language','question','evidence','suggested_answer','suggested_ids','decision','reviewer','approved_answer','approved_ids','notes']);w.writeheader()
        for k,r in candidates().items():
            u=json.loads(r['messages'][1]['content']);a=json.loads(r['messages'][2]['content']);w.writerow(dict(family_id=k,digest=digest(r),language=u['language'],question=u['question'],evidence=json.dumps(u['evidence'],ensure_ascii=False),suggested_answer=a['answer'],suggested_ids='|'.join(a['evidence_ids']),decision='pending'))

def build(path,out):
    rows=candidates(); approved=[];seen=set()
    with open(path,encoding='utf-8-sig',newline='') as f:
        for x in csv.DictReader(f):
            k=x['family_id'];r=rows[k]
            if k in seen or x['digest']!=digest(r):raise ValueError('Duplicate or stale review row')
            seen.add(k)
            if x['decision'] not in ('pending','reject','approve'):raise ValueError('Invalid decision')
            if x['decision']!='approve':continue
            if not x['reviewer'].strip() or not x['approved_answer'].strip():raise ValueError('Explicit reviewer and approved answer required')
            u=json.loads(r['messages'][1]['content']);ids=x['approved_ids'].split('|')
            if not set(ids)<={e['id'] for e in u['evidence']}:raise ValueError('Invalid approved evidence')
            r=copy.deepcopy(r);r.update(review_status='team_approved',reviewer=x['reviewer'],provenance='public_document_training_only',variant='supported');r['messages'][2]['content']=json.dumps(dict(status='answered',answer=x['approved_answer'],evidence_ids=ids),ensure_ascii=False);approved.append(r)
    if len(approved)<20:raise ValueError('Require at least 20 reviewed families for pilot split; not a quality guarantee')
    # Group by shared evidence IDs and family; no shared cited evidence across partitions.
    groups=[]
    for r in approved:
        ids={e['id'] for e in json.loads(r['messages'][1]['content'])['evidence']};matches=[g for g in groups if g[0]&ids]; members=[r]
        for g in matches:ids|=g[0];members+=g[1];groups.remove(g)
        groups.append((ids,members))
    groups.sort(key=lambda g:hashlib.sha256('|'.join(sorted(g[0])).encode()).hexdigest())
    va=[];tr=[];target=max(4,round(len(approved)*.2))
    for _,g in groups:
        (va if len(va)<target else tr).extend(g)
    if len(tr)<10 or len(va)<4:raise ValueError('Insufficient disjoint evidence groups')
    out=Path(out);out.mkdir(parents=True,exist_ok=False)
    for name,rr in [('train',tr),('validation',va)]:
        with open(out/(name+'.jsonl'),'w') as f:
            for r in rr:
                f.write(json.dumps(r,ensure_ascii=False)+'\n');n=copy.deepcopy(r);n['variant']='empty_context';u=json.loads(n['messages'][1]['content']);u['evidence']=[];n['messages'][1]['content']=json.dumps(u,ensure_ascii=False);n['messages'][2]['content']=json.dumps(dict(status='insufficient',answer='',evidence_ids=[]));f.write(json.dumps(n,ensure_ascii=False)+'\n')
    print({'train_families':len(tr),'validation_families':len(va)})
if __name__=='__main__':
    p=argparse.ArgumentParser();s=p.add_subparsers(dest='cmd',required=True);a=s.add_parser('export');a.add_argument('path');a=s.add_parser('build');a.add_argument('path');a.add_argument('out');a=p.parse_args();export(a.path) if a.cmd=='export' else build(a.path,a.out)
