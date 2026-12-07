"""Fixed-corpus development experiment. Reads train/val only, never final test."""
import argparse,json,re
from pathlib import Path
import numpy as np,pandas as pd
from sklearn.model_selection import GroupKFold
from sklearn.linear_model import LogisticRegression
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import f1_score
from stage1 import Index,router,tok,order,ranks,norm
TERMS=[('ضريبة القيمة المضافة','value added tax VAT'),('الفوترة الإلكترونية','electronic invoicing'),('نظام العمل','labor law labour law'),('التأمينات الاجتماعية','social insurance GOSI'),('حماية البيانات الشخصية','personal data protection PDPL'),('الأمن السيبراني','cybersecurity'),('الحوسبة السحابية','cloud computing cloud cybersecurity CCC'),('مقدم الخدمة السحابية','cloud service provider CSP'),('المحتوى المحلي','local content'),('المنافسات والمشتريات الحكومية','government tenders procurement'),('التعاملات الإلكترونية','electronic transactions'),('التسجيل','registration'),('الإجازة السنوية','annual leave'),('الأعياد والمناسبات','public holidays'),('نقل البيانات','data transfer'),('الموافقة','consent'),('التشفير','encryption cryptographic'),('عقد العمل','employment contract'),('اللائحة التنفيذية','implementing regulation'),('سجل تجاري','commercial registration'),('تمويل','funding financing'),('الرسوم','fees'),('ترخيص','license licensing')]
def expand(q):
    nq=norm(q); extra=[]
    for ar,en in TERMS:
        if norm(ar) in nq: extra.append(en)
        if any(re.search(r'\b'+re.escape(norm(t))+r'\b',nq) for t in en.split() if len(t)>3 or t.isupper()): extra.append(ar)
    return q+' '+' '.join(dict.fromkeys(extra))
def lang(q): return 'ar' if re.search('[\u0600-\u06ff]',q) else 'en'
def main():
    p=argparse.ArgumentParser();p.add_argument('--v2',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--extra',type=Path);a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True)
    tr=pd.read_csv(a.v2/'data/splits/train.csv');va=pd.read_csv(a.v2/'data/splits/val.csv');ch=pd.read_csv(a.v2/'data/processed/chunks.csv');assert not set(tr.family_id)&set(va.family_id);assert set(tr.split)=={'train'} and set(va.split)=={'val'}
    translations=Path(__file__).with_name('translations.txt').read_text().splitlines(); expected=[f'V1T{i:03}' for i in range(89)]+[f'N{i:03}' for i in list(range(72,83))+list(range(84,90))];assert list(tr.qid)==expected and len(translations)==len(tr)
    tr['language']=tr.question.map(lang);tr['augmentation']='original';add=tr.copy();add['qid']+='_TR';add['question']=translations;add['language']=add.question.map(lang);add['augmentation']='assistant_translation_unreviewed';add['provenance']='stage2_assistant_translation_unreviewed';add[['reference_answer','answer_key','answer_must']]=None
    aug=pd.concat([tr,add],ignore_index=True);assert aug.family_id.nunique()==tr.family_id.nunique();aug.to_csv(a.out/'train_bilingual_provisional.csv',index=False)
    raw=Index(ch.original_text.tolist()); titled=Index([(str(t)+' '+str(t)+' '+(str(p) if pd.notna(p) else '')+' '+str(x)) for t,p,x in zip(ch.title,ch.parent_id,ch.original_text)])
    child=[]; parent=[]
    for i,r in enumerate(ch.itertuples()):
        w=r.original_text.split()
        for j in range(0,max(1,len(w)-15),55):
            child.append(str(r.title)+' '+(str(r.parent_id) if pd.notna(r.parent_id) else '')+' '+' '.join(w[j:j+70]));parent.append(i)
    ci=Index(child); parent=np.array(parent);ids=ch.chunk_id.to_numpy();lookup={v:i for i,v in enumerate(ids)}; domains=ch.domain.to_numpy(); titles=[set(tok(t)) for t in ch.title]
    oof={}
    for i,j in GroupKFold(5).split(aug,groups=aug.family_id):
        m=router().fit(aug.question.iloc[i],aug.domain.iloc[i]);oof.update(zip(aug.qid.iloc[j],m.predict(aug.question.iloc[j])))
    dm=router().fit(aug.question,aug.domain);vd=dict(zip(va.qid,dm.predict(va.question)));base=router().fit(tr.question,tr.domain)
    ds=[]
    for name,m in [('original',base),('bilingual',dm)]:
        pr=m.predict(va.question)
        for l in ['all','ar','en']:
            sel=np.ones(len(va),bool) if l=='all' else va.question.map(lang).eq(l).to_numpy(); ds.append(dict(model=name,language=l,n=int(sel.sum()),accuracy=float((pr[sel]==va.domain.to_numpy()[sel]).mean()),macro_f1=f1_score(va.domain.to_numpy()[sel],pr[sel],average='macro',zero_division=0)))
    pd.DataFrame(ds).to_csv(a.out/'domain_validation.csv',index=False)
    def build(r,domain):
        q=r.question;ss=raw.scores(q);ts=titled.scores(q);es=titled.scores(expand(q));cs=[]
        for s in ci.scores(expand(q)):
            z=np.zeros(len(ids));np.maximum.at(z,parent,s);cs.append(z)
        allscores=ss+ts+es+cs;rr=[ranks(s) for s in allscores];cand=np.unique(np.concatenate([order(s)[:20] for s in allscores]));words=set(tok(q));gold={lookup[g] for g in str(r.gold).split('|') if g in lookup};X=[]
        for j in cand:
            X.append([*[s[j]/max(abs(s).max(),1e-9) for s in allscores],*[1/(1+z[j]) for z in rr],len(words&raw.words[j])/max(len(words),1),len(words&titles[j])/max(len(words),1),float(domains[j]==domain)])
        return allscores,cand,np.array(X),np.isin(cand,list(gold)).astype(int),gold
    if a.extra:
        extra=pd.read_csv(a.extra);assert set(extra.split)=={'train'} and not set(extra.family_id)&set(tr.family_id) and not set(extra.family_id)&set(va.family_id);tr=pd.concat([tr,extra],ignore_index=True)
    import joblib
    from collections import Counter
    docs=[tok(t) for t in ch.original_text]; docsets=[set(t) for t in docs]
    df=Counter(w for d in docsets for w in d)
    idf=lambda w: np.log(1+(len(docs)-df.get(w,0)+.5)/(df.get(w,0)+.5))
    bigrams=[set(zip(d,d[1:])) for d in docs]
    def enriched(r):
        ss,cand,X,y,gold=build(r,'unused'); q=tok(r.question); qe=tok(expand(r.question)); uq=set(q); ue=set(qe); qb=set(zip(q,q[1:])); weights={w:idf(w) for w in ue}; total=sum(weights.values()) or 1
        features=[]
        for j in cand:
            common=ue&docsets[j]; orig=uq&docsets[j]
            features.append([sum(weights[w] for w in common)/total, sum(idf(w) for w in orig)/(sum(idf(w) for w in uq) or 1),len(qb&bigrams[j])/max(1,len(qb)), len(orig)/max(1,len(docsets[j])), np.log1p(len(docs[j])), sum(w in docsets[j] for w in q if any(c.isdigit() for c in w))/max(1,sum(any(c.isdigit() for c in w) for w in q))])
        return ss,cand,np.column_stack([X[:,:-1],features]),y,gold
    cache={r.qid:enriched(r) for r in tr.itertuples() if r.answerable==1}
    vc={r.qid:enriched(r) for r in va.itertuples() if r.answerable==1}
    def pack(x,extra):
        ss,cand,X,y,gold=x; fusion=sum(1/(61+ranks(s)) for s in ss); ix=np.argsort(-fusion[cand],kind='stable')[:90]
        return cand[ix],X[ix] if extra else X[ix,:-6],y[ix],gold
    rows=[]; models={}
    for extra in [False,True]:
        gs=[pack(x,extra) for x in cache.values()];gs=[g for g in gs if g[2].sum()>0]; X=np.vstack([g[1] for g in gs]); y=np.concatenate([g[2] for g in gs]); scaler=StandardScaler().fit(X)
        for kind in ['pointwise','pairwise']:
            for C in [.1,1,10]:
                if kind=='pointwise':
                    model=LogisticRegression(class_weight='balanced',max_iter=1000,C=C).fit(scaler.transform(X),y)
                else:
                    diffs=[]; weights=[]
                    for _,F,Y,_ in gs:
                        Z=scaler.transform(F); pos=Z[Y==1];neg=Z[Y==0]; d=(pos[:,None,:]-neg[None,:,:]).reshape(-1,Z.shape[1]); diffs.append(d); weights.extend([1/len(d)]*len(d))
                    D=np.vstack(diffs); w=np.array(weights); model=LogisticRegression(max_iter=1000,C=C,fit_intercept=False).fit(np.vstack([D,-D]),np.r_[np.ones(len(D)),np.zeros(len(D))],sample_weight=np.r_[w,w])
                name=f'{kind}_extra{int(extra)}_C{C}';models[name]=(scaler,model,extra)
                for r in va.itertuples():
                    if not r.answerable:continue
                    ids2,F,Y,gold=pack(vc[r.qid],extra);ranked=ids2[order(model.decision_function(scaler.transform(F)))]; rank=next((i+1 for i,j in enumerate(ranked) if j in gold),None);rows.append(dict(qid=r.qid,method=name,rank=rank,candidate_hit=bool(set(ids2)&gold),n_candidates=len(ids2)))
    d=pd.DataFrame(rows);d.to_csv(a.out/'per_question.csv',index=False);metrics=[]
    for name,g in d.groupby('method'):
        metrics.append(dict(method=name,n=len(g),candidate_hit=g.candidate_hit.mean(),mean_candidates=g.n_candidates.mean(),MRR=(1/g['rank']).fillna(0).mean(),**{f'Hit@{j}':(g['rank']<=j).mean() for j in [1,3,5,10,30]}))
    md=pd.DataFrame(metrics).sort_values(['Hit@3','MRR'],ascending=False);md.to_csv(a.out/'metrics.csv',index=False);print(md.to_string(index=False));best=md.iloc[0].method;joblib.dump(models[best],a.out/'experimental_ranker.joblib');(a.out/'selection.json').write_text(json.dumps({'best_development':best,'train_questions':len(cache),'train_usable':len(gs),'validation_questions':len(vc),'test_read':False,'status':'development only; provisional labels; not deployed'},indent=2))
if __name__=='__main__':main()
