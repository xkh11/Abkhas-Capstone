"""Public-corpus integration candidate. No private storage or training. Trusted local artifacts only."""
import re
from pathlib import Path
from collections import Counter
import numpy as np
import pandas as pd
import joblib
from stage1 import Index,tok,order,ranks
from ranking_experiment import expand
from response_policy import route,language,fallback,BUSINESS,REGULATORY
from generation_v3 import pack,messages,validate,validation_reason
from official_faq import OfficialFAQ,intellectual_property_query,launch_readiness_query,normalize
from curated_search import CuratedSearch
from query_bridge import variants
from supplemental_evidence import search as supplemental_search
import grounded_text
from dense import doc_text
import relevance_guard as guard
ROOT=Path(__file__).resolve().parent
# Words of a question about Abkhas's own analysis or site (on normalized text: أ/إ/آ read as ا, ى as ي).
# Without one of them, or a category's name, the model cards stay out of the evidence, so a regulation question keeps its whole budget.
MODEL_TOPIC=re.compile(r'مجال|فرص|اولوي|مؤشر|ترتيب|توطين|(?<!\w)(?:ال)?سوق(?!\w)|منافس|شكاو|شكوي|اطلاق|الموقع|صفح[هة]|نماذج|نموذج|ابخص'
                       r'|categor|opportunit|priorit|\brank|\bmarket|competit|complain|launch|\bsite\b|\bpages?\b|\bmodels?\b|abkhas|locali')
def model_question(q,aliases):
    """True when the question is about the team's results or the site, or names one of the 16 categories."""
    q=normalize(q);return bool(MODEL_TOPIC.search(q) or (aliases and aliases.search(q)))
def alias_pattern(rows):
    names=sorted({normalize(a) for r in rows for a in r.get('aliases',[])},key=len,reverse=True)
    stems=[re.escape(n[2:] if n.startswith('ال') else n) for n in names if n]
    # Arabic names may carry و/ب/ل/لل/ال in front: "بالمحاسبة", "للموارد البشرية"
    return re.compile(r'(?<!\w)(?:و?(?:ب|ل|ك)?(?:ال)?|لل)(?:'+'|'.join(stems)+r')(?!\w)') if stems else None
SAUDI_WORD={'مش':'مو','ده':'هذا','دي':'هذي','كده':'كذا','كتير':'كثير','كتيرة':'كثيرة','عايز':'تبي','ازاي':'كيف','إزاي':'كيف','شو':'وش','تاني':'ثاني','تانية':'ثانية'}  # Egyptian and Levantine
EGYPTIAN=re.compile(r'(?<![\w])(?:'+'|'.join(SAUDI_WORD)+r')(?![\w])')
OLD_ZATCA,NEW_ZATCA='الهيئة العامة للزكاة والدخل','هيئة الزكاة والضريبة والجمارك'
# Hur gets the user's own idea from the site. Only these fields pass, cut short; the engine never stores them.
PROJECT_FIELDS={'category':20,'category_name':80,'stage':40,'city':40,'capital':40,'timeline':40,'biz':60,'customers':60,'desc':500,'problem':500}
def project_profile(raw):
    if not isinstance(raw,dict):return {}
    out={}
    for key,limit in PROJECT_FIELDS.items():
        v=raw.get(key)
        if isinstance(v,(int,float)) and not isinstance(v,bool):v=str(v)
        if isinstance(v,list):v='، '.join(str(x)[:limit] for x in v[:8] if isinstance(x,(str,int,float)) and str(x).strip())
        if isinstance(v,str) and v.strip():out[key]=v.strip()[:limit]
    return out
def current_names(text):
    """Old regulations name the old authority; keep the legal wording and give today's name once."""
    if OLD_ZATCA not in text or NEW_ZATCA in text:return text
    return text.replace(OLD_ZATCA,f'{OLD_ZATCA} (اسمها الحالي: {NEW_ZATCA})',1)
SMALL_TALK=('salam','greeting','check_in','thanks')
CACHED=('ch','raw','titled','ci','parent','titles','docs','docsets','df','bigrams')
class Retriever:
    def __init__(self,root=ROOT):
        root=Path(root); src=root/'chunks.csv'; cache=root/'.index_cache.joblib'
        key=(src.stat().st_size,src.stat().st_mtime_ns)
        # Building the lexical index takes ~15 s; reuse it until chunks.csv changes.
        state=joblib.load(cache) if cache.exists() else {}
        if state.get('key')==key:
            self.__dict__.update({k:state[k] for k in CACHED})
        else:
            self._build(src); joblib.dump({'key':key,**{k:getattr(self,k) for k in CACHED}},cache)
        self.scaler,self.model,self.extra=joblib.load(root/'experimental_ranker.joblib')
        self.embedder=None
    def _build(self,src):
        self.ch=pd.read_csv(src).fillna(''); ch=self.ch
        self.raw=Index(ch.original_text.tolist()); self.titled=Index([f'{t} {t} {p} {x}' for t,p,x in zip(ch.title,ch.parent_id,ch.original_text)])
        child=[];parent=[]
        for i,r in enumerate(ch.itertuples()):
            w=r.original_text.split()
            for j in range(0,max(1,len(w)-15),55):
                child.append(f'{r.title} {r.parent_id} '+ ' '.join(w[j:j+70]));parent.append(i)
        self.ci=Index(child);self.parent=np.array(parent);self.titles=[set(tok(t)) for t in ch.title]
        self.docs=[tok(t) for t in ch.original_text];self.docsets=[set(t) for t in self.docs];self.df=Counter(w for d in self.docsets for w in d);self.bigrams=[set(zip(d,d[1:])) for d in self.docs]
    def enable_dense(self,embedder):
        self.dvec=embedder.documents([doc_text(t,x) for t,x in zip(self.ch.title,self.ch.original_text)]);self.embedder=embedder
    def row(self,i,score):
        r=self.ch.iloc[i];return dict(id=r.chunk_id,text=r.original_text,title=r.title,url=r.source_url,page=r.page_start,legal_status=r.legal_status,verified_at=r.verified_at,score=float(score))
    def hybrid(self,q,k=10):
        """Keyword ranking fused with meaning ranking (reciprocal rank). Falls back to keywords alone."""
        lex=self.search(q,30)
        if self.embedder is None:return lex[:k]
        try:sims=self.dvec@self.embedder.query(q)
        except Exception:return lex[:k]
        plan=guard.intent(q)
        if plan:sims=np.where(self.ch.source_id.isin(plan['sources']).to_numpy(),sims,-1.0)
        fused={};rows={}
        for rank,x in enumerate(lex):fused[x['id']]=1/(60+rank);rows[x['id']]=x
        for rank,i in enumerate(order(sims)[:30]):
            x=self.row(i,sims[i]);fused[x['id']]=fused.get(x['id'],0)+1/(60+rank);rows.setdefault(x['id'],x)
        return [rows[i] for i in sorted(fused,key=lambda i:-fused[i])[:k]]
    def idf(self,w):
        n=len(self.docs);d=self.df.get(w,0);return np.log(1+(n-d+.5)/(d+.5))
    def search(self,q,k=10,bridge=True):
        plan=guard.intent(q) if bridge else None
        if plan:
            # Search all eligible chunks rather than filtering a globally truncated top-k.
            eq=plan['query']; idx=np.flatnonzero(self.ch.source_id.isin(plan['sources']).to_numpy())
            ss=self.raw.scores(eq)+self.titled.scores(eq)
            score=sum(1/(20+ranks(v[idx])) for v in ss)
            if plan['threshold']:
                aspects=['mandatory','voluntary'] if plan['aspect']=='both' else [plan['aspect']]
                score+=np.array([0.5*any(guard.threshold_amounts(self.ch.iloc[j].original_text,a) for a in aspects) for j in idx])
            out=[]
            for i in order(score)[:k]:
                r=self.ch.iloc[idx[i]]
                out.append(dict(id=r.chunk_id,text=r.original_text,title=r.title,url=r.source_url,page=r.page_start,legal_status=r.legal_status,verified_at=r.verified_at,score=float(score[i])))
            return out
        alternatives=variants(q) if bridge else []
        if alternatives:
            # Rank in the corpus language; keep the original user question for generation.
            ranked=[self.search(v,k,bridge=False) for v in alternatives]
            # Interleave different aspects; never treat the ranker scores as calibrated probabilities.
            out=[];seen=set()
            for i in range(k):
                for rows in ranked:
                    if i<len(rows) and rows[i]['id'] not in seen:
                        out.append(rows[i]);seen.add(rows[i]['id'])
                        if len(out)==k:return out
            return out
        eq=expand(q);ss=self.raw.scores(q)+self.titled.scores(q)+self.titled.scores(eq)
        for s in self.ci.scores(eq):
            z=np.zeros(len(self.ch));np.maximum.at(z,self.parent,s);ss.append(z)
        rr=[ranks(s) for s in ss];cand=np.unique(np.concatenate([order(s)[:20] for s in ss]));fusion=sum(1/(61+r) for r in rr)
        cand=cand[np.argsort(-fusion[cand],kind='stable')[:90]]
        qt=tok(q);uq=set(qt);ue=set(tok(eq));qb=set(zip(qt,qt[1:]));weights={w:self.idf(w) for w in ue};total=sum(weights.values()) or 1;orig_total=sum(self.idf(w) for w in uq) or 1
        X=[]
        for j in cand:
            orig=uq&self.docsets[j];common=ue&self.docsets[j]
            base=[*[s[j]/max(abs(s).max(),1e-9) for s in ss],*[1/(1+r[j]) for r in rr],len(orig)/max(len(uq),1),len(uq&self.titles[j])/max(len(uq),1)]
            ex=[sum(weights[w] for w in common)/total,sum(self.idf(w) for w in orig)/orig_total,len(qb&self.bigrams[j])/max(1,len(qb)),len(orig)/max(1,len(self.docsets[j])),np.log1p(len(self.docs[j])),sum(w in self.docsets[j] for w in qt if any(c.isdigit() for c in w))/max(1,sum(any(c.isdigit() for c in w) for w in qt))]
            X.append(base+ex if self.extra else base)
        scores=self.model.decision_function(self.scaler.transform(np.array(X)))
        out=[]
        for p in order(scores)[:k]:
            r=self.ch.iloc[cand[p]];out.append(dict(id=r.chunk_id,text=r.original_text,title=r.title,url=r.source_url,page=r.page_start,legal_status=r.legal_status,verified_at=r.verified_at,score=float(scores[p])))
        return out
class PublicAssistant:
    def __init__(self,retriever,tokenizer,generator,protocol="json",checker=None):
        if protocol not in ("json","text"):raise ValueError("unknown protocol")
        self.protocol=protocol
        # checker: the fact-check call; a cheaper, deterministic generator (temperature 0, no reasoning) when given.
        self.retriever=retriever;self.tokenizer=tokenizer;self.generator=generator;self.checker=checker or generator;self.routes=checker is not None;self.faq=OfficialFAQ();self.curated_search=CuratedSearch()
        # The team's model results and the site guide (build_model_cards.py), cited like any card but marked as Abkhas estimates.
        self.model_search=CuratedSearch(ROOT/'model_cards.json',evidence_type='abkhas_model_result',expires=False) if (ROOT/'model_cards.json').exists() else None
        self.model_aliases=alias_pattern(self.model_search.rows) if self.model_search else None
        self.site_search=CuratedSearch(ROOT/'site_cards.json',evidence_type='abkhas_site_requirement',expires=False) if (ROOT/'site_cards.json').exists() else None
    def enable_dense(self,embedder):
        """Meaning search for the retriever and both card sets, with one embedder."""
        self.retriever.enable_dense(embedder);self.curated_search.enable_dense(embedder)
        if self.model_search:self.model_search.enable_dense(embedder)
        if self.site_search:self.site_search.enable_dense(embedder)
    def answer(self,request,trace=None):
        result=self._respond(request,trace)
        # Egyptian words slip in now and then; Saudi users say مو, هذا, هذي.
        if isinstance(result.get('answer'),str):result['answer']=current_names(EGYPTIAN.sub(lambda m:SAUDI_WORD[m.group(0)],result['answer']))
        return result
    def _respond(self,request,trace=None):
        q=request.get('query','');lang=language(q if isinstance(q,str) else '',request.get('language','auto'))
        if any(key in request for key in ('project_id','project_snapshot','investor_id','user_context')):return fallback('forbidden',lang)
        history=request.get('history') or []
        if not isinstance(q,str) or len(q)>4000 or not isinstance(history,list):return fallback('clarification',lang)
        state=route(q)
        if state in SMALL_TALK and self.protocol=="text":return self._chat(q,lang,state,trace,request.get('role')=='hur')
        history=grounded_text.recent(history);asked=q
        project=project_profile(request.get('idea_profile')) if request.get('role')=='hur' else {}
        said=' '.join([x['content'] for x in history if x['role']=='user']+[q]+list(project.values())) if history or project else None # the user's own words: amounts in them may appear in the answer
        # One cheap call sorts the message and rewrites a follow-up; it runs whenever a separate checker is set, or a conversation needs resolving.
        if state=='retrieve' and self.protocol=='text' and (self.routes or history):
            kind,q=grounded_text.understand(self.checker,q,history)
            # Business and regulation words overrule a "small talk" or "off-topic" call.
            if kind in ('chat','out_of_scope') and (BUSINESS.search(q) or REGULATORY.search(q)):kind='question'
            if trace is not None:trace.update(message_type=kind,standalone_query=q)
            if kind=='chat':return self._chat(asked,lang,'playful',trace,request.get('role')=='hur')
            if kind=='out_of_scope':return fallback('out_of_scope',lang)
            # The router never sees Hur's project, so «هل رأس مالي يكفي؟» looks unclear to it; with a project it is a question about that project.
            if kind=='unclear' and not project:return grounded_text.clarify_result(grounded_text.UNCLEAR[lang])
            state=route(q)
        if state!='retrieve':return fallback(state,lang)
        name=project.get('category_name')
        if name and normalize(name) not in normalize(q):q=f'{q} (مشروعي في مجال {name})'
        if self.protocol=="text":
            reviewed=grounded_text.reviewed_guide(q,lang)
            if reviewed is not None:
                if trace is not None:trace["route"]="reviewed_procedural_guide"
                return reviewed
        supplemental=supplemental_search(q)
        curated=self.faq.answer(q,lang)
        first=[]
        if curated is not None and not supplemental:
            # A topic match is a reviewed card, not an exact question: let the model tailor it to the question.
            if self.protocol=="text" and curated['answer_origin']=='reviewed_topic':
                first=[self.curated_search.card(curated['sources'][0]['id'])]
            else:
                if trace is not None:trace['route']=curated['answer_origin']
                return curated
        if intellectual_property_query(q) and self.protocol!="text":
            if trace is not None:trace['route']='ip_evidence_unavailable'
            return fallback('insufficient',lang)
        if launch_readiness_query(q) and not first:
            if trace is not None:trace['route']='launch_evidence_unavailable'
            return fallback('clarification',lang)
        try:
            if self.protocol=="text":return grounded_text.drop_unasked_salam(asked,self._answer_text(q,lang,first+supplemental,trace,said,project))
            candidates=self.retriever.search(q,10)
            if trace is not None:
                trace.update(query_variants=variants(q),retrieved=[{k:v for k,v in x.items() if k!='text'} for x in supplemental+candidates],attempts=[])
            raw=None;ev=[]
            for k in (3,10):
                extra=self.curated_search.search(q) if k==10 else []
                # Prefer the dated source guide to unrelated legal hits for incorporation steps.
                pool=(supplemental+[x for x in extra if x['id'] in ('KB10_01','KB10_03')]) if supplemental else extra+candidates[:k]
                ev=pack(self.tokenizer,q,pool,lang)
                if not ev:
                    if trace is not None:trace['attempts'].append({'depth':k,'reason':'no_evidence_fits'})
                    continue
                raw=self.generator(messages(q,ev,lang))
                result=validate(raw,ev,lang)
                if trace is not None:
                    trace['attempts'].append({'depth':k,'evidence_ids':[x['id'] for x in ev],'reason':validation_reason(raw,ev),'raw_generation':raw})
                if result['status']=='answered':return result
            # Retry once only for a formatting failure in the final attempt.
            if ev and raw is not None and validation_reason(raw,ev)=='malformed_json':
                retry_messages=messages(q,ev,lang)
                retry_messages[0]['content'] += ' Output a compact single-line JSON object. No fences or literal line breaks inside strings. Use a short answer and the supplied evidence IDs.'
                raw_retry=self.generator(retry_messages)
                result=validate(raw_retry,ev,lang)
                if trace is not None:
                    trace['attempts'].append({'depth':k,'retry':'format','evidence_ids':[x['id'] for x in ev],'reason':validation_reason(raw_retry,ev),'raw_generation':raw_retry})
                if result['status']=='answered':return result
            return fallback('insufficient',lang)
        except Exception as exc:
            if trace is not None:trace['error_type']=type(exc).__name__
            return fallback('unavailable',lang)

    def _chat(self,q,lang,state,trace,hur=False):
        """Greetings and thanks: one short model call with no evidence, so the reply sounds natural."""
        if trace is not None:trace['route']='small_talk'
        try:reply=grounded_text.tidy_chat(q,(self.generator(grounded_text.chat_messages(q,lang,state=='playful',hur)) or '').strip())
        except Exception:reply=''
        return grounded_text.chat_result(reply) if reply else fallback(state,lang)
    def hur_cards(self,q,project):
        """Hur's own cards: the project's category result, then the site's obligation and programme cards."""
        out=[]
        code=f"MODEL_{project.get('category','')}"
        if self.model_search and any(r['id']==code for r in self.model_search.rows):out.append(self.model_search.card(code))
        if self.site_search:out+=self.site_search.search(q,3,min_score=.2)
        return out
    def _answer_text(self,q,lang,first,trace,said=None,project=None):
        search=getattr(self.retriever,'hybrid',self.retriever.search)
        if project:first=first+[x for x in self.hur_cards(q,project) if x['id'] not in {y['id'] for y in first}]
        cards=[x for x in self.curated_search.search(q,3) if x['id'] not in {y['id'] for y in first}]
        models=[x for x in self.model_search.search(q,2,min_score=.3) if x['id'] not in {y['id'] for y in first}] if self.model_search and model_question(q,self.model_aliases) else []
        candidates=search(q,20)
        pool=grounded_text.drop_covered_site_cards(first+cards+models+guard.filter_pool(q,candidates))
        if grounded_text.NAMES_ABKHAS.search(q):pool=[grounded_text.ABOUT_ABKHAS]+pool
        if trace is not None:trace.update(route='grounded_text',query_variants=variants(q),retrieved=[{k:v for k,v in x.items() if k!='text'} for x in pool],attempts=[])
        ev=grounded_text.pack(self.tokenizer,q,pool,lang,project=project)
        m=grounded_text.messages(q,ev,lang,project=project)
        for attempt in (1,2,3):
            raw=self.generator(m)
            kind,payload=grounded_text.classify(raw,lang)
            result,reason=None,kind
            if kind=='out_of_scope':result=fallback('out_of_scope',lang)
            elif kind=='clarify':result=grounded_text.clarify_result(payload)
            elif kind=='insufficient':result=grounded_text.insufficient_result(payload,lang,q)
            elif kind=='general':result=grounded_text.general_result(payload,lang)
            elif kind=='chat' and (BUSINESS.search(q) or REGULATORY.search(q)):
                # a business question never gets small talk: the reply is a question back or a no-source note
                asks=grounded_text.only_asks(payload)
                result,kind=(grounded_text.clarify_result(asks),'clarify') if asks else (grounded_text.insufficient_result(payload,lang,q),'insufficient')
            elif kind=='chat':result=grounded_text.chat_result(payload)
            elif kind=='grounded':
                result,reason=grounded_text.validate(raw,ev,lang)
                asks=result['status']=='answered' and grounded_text.only_asks(result['answer'])
                if asks:result,kind,reason=grounded_text.clarify_result(asks),'clarify','only_asks_a_question'
                elif result['status']=='answered':
                    cited=[x for x in ev if x['id'] in {s['id'] for s in result['sources']}]
                    # a market claim or a capital verdict is one sentence: drop it rather than rewrite the whole answer
                    result['answer']=grounded_text.drop_unsupported_claims(result['answer'],cited,project) or result['answer']
                    reason=(guard.validate_answer(q,result['answer'],cited,said) or grounded_text.bare_negative(result['answer'])
                            or grounded_text.weak_evidence_unsaid(result['answer'],cited)
                            or grounded_text.unofficial_unsaid(result['answer'],cited)
                            or grounded_text.period_label_mismatch(result['answer'],cited)
                            or grounded_text.market_claim_unsaid(result['answer'],cited)
                            or grounded_text.official_marked_unofficial(result['answer'],cited)
                            or (project and grounded_text.capital_verdict(result['answer'],project.get('capital')))
                            or grounded_text.verify(self.checker,q,result['answer'],cited,said) or 'verified')
                    if reason!='verified':result=None
                else:result=None
            else:reason=payload
            if trace is not None:trace['attempts'].append({'depth':attempt,'evidence_ids':[x['id'] for x in ev],'reason':reason,'raw_generation':raw})
            if result is not None:
                if kind=='grounded':result['citation_support_verified']=True
                return result
            # Retries tell the model what was wrong with its last reply.
            m=m+[{'role':'assistant','content':raw or ''},{'role':'user','content':grounded_text.retry_note(reason)}]
        return grounded_text.insufficient_note(self.checker,q,lang)
