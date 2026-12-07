"""Auxiliary search over public curated summaries, not a direct answer route.
Scores are lexical similarity, never confidence of factual correctness.
"""
from pathlib import Path
from datetime import date,timedelta
import json
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from official_faq import normalize,CHECKED,MAX_AGE
DENSE_MIN=0.55 # cosine: matching cards scored 0.57-0.80, unrelated ones at most 0.50

class CuratedSearch:
    def __init__(self,path=Path(__file__).with_name('official_faq.json'),today=date.today,evidence_type='curated_official_web_summary',expires=True):
        # expires: official summaries go stale after MAX_AGE; the team's model results are rebuilt from the members' files instead
        self.today=today; self.evidence_type=evidence_type; self.expires=expires; self.rows=json.loads(Path(path).read_text(encoding='utf-8')); self.docs=[]; self.parents=[]
        for i,r in enumerate(self.rows):
            for lang in ('ar','en'):
                for s in [r[lang],*r['queries_'+lang]]:
                    self.docs.append(normalize(s));self.parents.append(i)
        self.parents=np.array(self.parents)
        self.vec=[TfidfVectorizer(analyzer='word',ngram_range=(1,2)),TfidfVectorizer(analyzer='char_wb',ngram_range=(3,5))]
        self.mat=[v.fit_transform(self.docs) for v in self.vec]
        self.embedder=None
    def enable_dense(self,embedder):
        self.dvec=embedder.documents(['\n'.join((r['title'],r['ar'],r['en'])) for r in self.rows]);self.embedder=embedder
    def card(self,id):
        r=next(r for r in self.rows if r['id']==id)
        return dict(id=r['id'],text=r['ar']+chr(10)+r['en'],title=r['title'],url=r['url'],authority=r['authority'],checked_on=r.get('checked_on',CHECKED.isoformat()),evidence_type=self.evidence_type)
    def search(self,q,k=2,min_score=.18,dense_min=DENSE_MIN):
        if self.expires and not CHECKED<=self.today()<=CHECKED+MAX_AGE:return []
        raw=q;q=normalize(q)
        if not q:return []
        scores=sum((m@v.transform([q]).T).toarray().ravel() for v,m in zip(self.vec,self.mat))/2
        pooled=np.zeros(len(self.rows));np.maximum.at(pooled,self.parents,scores)
        dense=np.zeros(len(self.rows))
        if self.embedder is not None:
            try:dense=self.dvec@self.embedder.query(raw)
            except Exception:pass
        keep=(pooled>=min_score)|(dense>=dense_min)
        out=[]
        for i in np.argsort(-(dense+pooled),kind='stable')[:k]:
            if not keep[i]:continue
            r=self.rows[i];out.append(dict(id=r['id'],text=r['ar']+'\n'+r['en'],title=r['title'],url=r['url'],authority=r['authority'],checked_on=r.get('checked_on',CHECKED.isoformat()),evidence_type=self.evidence_type,score=float(pooled[i]),dense=float(dense[i])))
        return out
