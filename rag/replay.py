import argparse,json
import pandas as pd
from engine import Retriever
p=argparse.ArgumentParser();p.add_argument('--validation',required=True);a=p.parse_args()
df=pd.read_csv(a.validation);assert set(df.split)=={'val'};r=Retriever();rows=[]
for q in df.itertuples():
    if not q.answerable:continue
    gold=set(str(q.gold).split('|'));hits=r.search(q.question,90);rank=next((i+1 for i,h in enumerate(hits) if h['id'] in gold),None);rows.append(dict(qid=q.qid,rank=rank))
d=pd.DataFrame(rows);d.to_csv('replay_per_question.csv',index=False);m={'n':len(d),'MRR':float((1/d['rank']).fillna(0).mean()),**{f'Hit@{k}':float((d['rank']<=k).mean()) for k in (1,3,5,10,30)}};print(m);open('replay_metrics.json','w').write(json.dumps(m,indent=2))
