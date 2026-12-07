"""Development-only fixed-corpus retrieval experiment. No test-file access."""
import argparse, json, re, unicodedata
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer, TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from scipy.sparse import csr_matrix

def norm(s):
    s=unicodedata.normalize('NFKC',str(s)).lower()
    s=re.sub(r'[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u064b-\u0652\u0670ـ]','',s)
    return s.translate(str.maketrans('إأآٱةىؤئ','ااااهيوي'))
def tok(s): return re.findall(r'\w+',norm(s))
def order(s): return np.argsort(-s,kind='stable')
def ranks(s): return np.argsort(order(s))
class Index:
    def __init__(self,texts):
        self.texts=texts
        self.cv=CountVectorizer(analyzer=tok); X=self.cv.fit_transform(texts).tocsr().astype(float)
        length=np.asarray(X.sum(1)).ravel(); df=np.asarray((X>0).sum(0)).ravel(); n=len(texts)
        idf=np.log((n-df+.5)/(df+.5)); idf[idf<0]=.25*idf.mean()
        row=np.repeat(np.arange(n),np.diff(X.indptr)); X.data=X.data*2.5/(X.data+1.5*(.25+.75*length[row]/length.mean()))*idf[X.indices]
        self.B=X
        self.vec=[TfidfVectorizer(analyzer=a,ngram_range=g,preprocessor=norm,min_df=2,sublinear_tf=True,max_features=300000) for a,g in [('word',(1,2)),('char_wb',(3,5))]]
        self.mat=[v.fit_transform(texts) for v in self.vec]
        self.words=[set(tok(t)) for t in texts]
    def scores(self,q):
        return [np.asarray((self.B@self.cv.transform([q]).T).toarray()).ravel()]+[(x@v.transform([q]).T).toarray().ravel() for x,v in zip(self.mat,self.vec)]

def router(): return make_pipeline(TfidfVectorizer(analyzer='char_wb',ngram_range=(2,5),preprocessor=norm),LogisticRegression(max_iter=1000,class_weight='balanced'))
def main():
    p=argparse.ArgumentParser();p.add_argument('--v2',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    tr=pd.read_csv(a.v2/'data/splits/train.csv');va=pd.read_csv(a.v2/'data/splits/val.csv');ch=pd.read_csv(a.v2/'data/processed/chunks.csv');assert not set(tr.family_id)&set(va.family_id)
    assert set(tr.split)=={'train'} and set(va.split)=={'val'}
    idx=Index(ch.original_text.tolist()); ids=ch.chunk_id.to_numpy(); domains=ch.domain.to_numpy(); titles=[set(tok(t)) for t in ch.title]; lookup={v:i for i,v in enumerate(ids)}
    oof={}
    for i,j in GroupKFold(5).split(tr,groups=tr.family_id):
        m=router().fit(tr.question.iloc[i],tr.domain.iloc[i]);oof.update(zip(tr.qid.iloc[j],m.predict(tr.question.iloc[j])))
    dm=router().fit(tr.question,tr.domain);vd=dict(zip(va.qid,dm.predict(va.question)))
    def build(r,domain):
        ss=idx.scores(r.question); rr=[ranks(s) for s in ss]; cand=np.unique(np.concatenate([order(s)[:30] for s in ss])); words=set(tok(r.question)); gold={lookup[g] for g in str(r.gold).split('|') if g in lookup}; X=[]
        for j in cand:
            X.append([ss[0][j]/max(abs(ss[0]).max(),1e-9),ss[1][j],ss[2][j],*[1/(1+z[j]) for z in rr],len(words&idx.words[j])/max(len(words),1),len(words&titles[j])/max(len(words),1),float(domains[j]==domain)])
        return ss,cand,np.array(X),np.isin(cand,list(gold)).astype(int),gold
    train=[build(r,oof[r.qid]) for r in tr.itertuples() if r.answerable==1]; val=[(r,build(r,vd[r.qid])) for r in va.itertuples() if r.answerable==1]
    usable=[x for x in train if x[3].sum()>0]; X=np.vstack([x[2] for x in usable]);y=np.concatenate([x[3] for x in usable]);
    models={}
    for label,cols in [('no_domain',slice(0,8)),('oof_domain',slice(None))]:
        for kind,model in [('LR',LogisticRegression(class_weight='balanced',max_iter=1000)),('MLP',MLPClassifier(hidden_layer_sizes=(16,8),max_iter=250,random_state=42,alpha=.01))]:
            pipe=make_pipeline(StandardScaler(),model);pipe.fit(X[:,cols],y);models[kind+'_'+label]=(pipe,cols)
    rows=[]
    for r,(ss,cand,feat,labels,gold) in val:
        methods=dict(BM25=ss[0],word=ss[1],char=ss[2],RRF3=sum(1/(60+1+ranks(s)) for s in ss))
        for name,(m,cols) in models.items():
            s=np.full(len(ids),-np.inf);s[cand]=m.predict_proba(feat[:,cols])[:,1];methods[name]=s
        for name,s in methods.items():
            ranked=order(s); rank=next((i+1 for i,j in enumerate(ranked) if j in gold and np.isfinite(s[j])),None)
            rows.append(dict(qid=r.qid,language=r.language,method=name,rank=rank,candidate_hit=bool(gold&set(cand))))
    d=pd.DataFrame(rows);d.to_csv(a.out/'validation_per_question.csv',index=False)
    res=[]
    for name,g in d.groupby('method'):
        row={'method':name,'n':len(g),'MRR':(1/g['rank']).fillna(0).mean()}
        for k in [1,3,5,10,30]:row[f'Hit@{k}']=(g['rank']<=k).mean()
        res.append(row)
    result=pd.DataFrame(res).sort_values(['Hit@3','MRR'],ascending=False);result.to_csv(a.out/'validation_metrics.csv',index=False)
    meta=dict(train_questions=len(tr),validation_questions=len(va),validation_answerable=len(val),train_answerable=len(train),train_with_candidate_gold=len(usable),train_candidate_rows=len(y),positive_rows=int(y.sum()),candidate_union_hit=float(d[d.method=='BM25'].candidate_hit.mean()),test_accessed=False,protocol='fixed corpus, existing provisional labels; development only')
    (a.out/'run_metadata.json').write_text(json.dumps(meta,indent=2));print(result.to_string(index=False));print(meta)
if __name__=='__main__':main()
