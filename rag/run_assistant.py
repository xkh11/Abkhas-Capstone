"""Standalone RAG. Retrieval is local; generation runs on local Qwen, or on an API with --api-base. The conversation lives only in memory while it runs; nothing is saved and nothing is trained."""
import argparse,json,os
os.environ.setdefault('HF_HUB_DISABLE_TELEMETRY','1')
from engine import Retriever,PublicAssistant
from response_policy import route,language,fallback
from official_faq import OfficialFAQ,intellectual_property_query,launch_readiness_query
from supplemental_evidence import search as supplemental_search
from query_bridge import variants

def main():
    p=argparse.ArgumentParser();p.add_argument('--model',default='Qwen/Qwen2.5-1.5B-Instruct');p.add_argument('--adapter');p.add_argument('--protocol',choices=['text','json'],default='text',help='Natural text with citation line (default), or legacy JSON');p.add_argument('--retrieve-only',action='store_true');p.add_argument('--offline',action='store_true');p.add_argument('--query');p.add_argument('--browser',action='store_true',help='Open a local interface with right-to-left text support');p.add_argument('--json',action='store_true');p.add_argument('--port',type=int,default=0,help='Browser interface port (0 picks a free one)');p.add_argument('--diagnose',action='store_true',help='Print public-evidence diagnostics and raw generation; do not enter personal data');p.add_argument('--device',choices=['auto','cpu','cuda','mps'],default='auto')
    from api_llm import DEFAULTS
    p.add_argument('--api-base',help='OpenAI-compatible API, e.g. https://openrouter.ai/api/v1 or http://localhost:1234/v1 (LM Studio). Skips loading Qwen locally')
    p.add_argument('--api-model',default='qwen/qwen3.6-27b',help='Model name at the API')
    p.add_argument('--api-key-env',default='OPENROUTER_API_KEY',help='Environment variable that holds the API key (none needed for LM Studio)')
    p.add_argument('--temperature',type=float,default=DEFAULTS['temperature']);p.add_argument('--top-p',type=float,default=DEFAULTS['top_p'])
    p.add_argument('--max-tokens',type=int,help='Answer budget; default 768, or 4096 when reasoning is on')
    p.add_argument('--no-dense',action='store_true',help='Keyword search only; skip meaning search through the embeddings API')
    p.add_argument('--reasoning',choices=['off','low','medium','high'],default=DEFAULTS['reasoning'],help='Model thinking before it answers; off is faster and keeps the format stable')
    a=p.parse_args()
    print('Building local search index...',flush=True);r=Retriever();faq=OfficialFAQ()
    if not a.retrieve_only and a.api_base:
        from api_llm import ApproxTokenizer,make_generator,CHECKER
        key=os.environ.get(a.api_key_env)
        if 'openrouter.ai' in a.api_base and not key:p.error(f'Set {a.api_key_env} to your API key first')
        print(f'Using {a.api_model} at {a.api_base} (temperature {a.temperature}, reasoning {a.reasoning})',flush=True)
        generate=make_generator(a.api_base,a.api_model,key,a.temperature,a.top_p,a.max_tokens,a.reasoning)
        checker=make_generator(a.api_base,a.api_model,key,**CHECKER)
        e=PublicAssistant(r,ApproxTokenizer(),generate,protocol=a.protocol,checker=checker)
        if key and not a.no_dense:
            from dense import Embedder
            print('Loading meaning search (first run embeds the corpus, about 5 minutes)...',flush=True)
            emb=Embedder(a.api_base,key);r.enable_dense(emb);e.curated_search.enable_dense(emb)
    elif not a.retrieve_only:
        if a.offline:
            # Some tokenizer versions consult Hub metadata even with local_files_only.
            os.environ['HF_HUB_OFFLINE'] = '1'
        import torch
        from transformers import AutoTokenizer,AutoModelForCausalLM
        device=a.device if a.device!='auto' else ('cuda' if torch.cuda.is_available() else 'mps' if torch.backends.mps.is_available() else 'cpu')
        print(f'Loading Qwen on {device}...',flush=True)
        opts=dict(trust_remote_code=False,local_files_only=a.offline)
        tok=AutoTokenizer.from_pretrained(a.model,**opts)
        model=AutoModelForCausalLM.from_pretrained(a.model,**opts,dtype=torch.float32 if device=='cpu' else torch.float16).to(device).eval()
        if a.adapter:
            from peft import PeftModel
            model=PeftModel.from_pretrained(model,a.adapter,local_files_only=a.offline).eval()
        def generate(m):
            ids=tok.apply_chat_template(m,tokenize=True,add_generation_prompt=True,return_tensors='pt').to(device)
            with torch.inference_mode():out=model.generate(ids,attention_mask=torch.ones_like(ids),max_new_tokens=768,do_sample=False,pad_token_id=tok.eos_token_id)
            return tok.decode(out[0,ids.shape[-1]:],skip_special_tokens=True)
        e=PublicAssistant(r,tok,generate,protocol=a.protocol)
    def answer(q,history=None):
        if not a.retrieve_only:
            trace={} if a.diagnose else None
            result=e.answer({'query':q,'history':history or []},trace=trace)
            if trace is not None:result['diagnostics']=trace
            return result
        state=route(q);lang=language(q)
        if state!='retrieve':return fallback(state,lang)
        guide=supplemental_search(q)
        card=faq.answer(q,lang) if not guide else None
        if not guide and not card and intellectual_property_query(q):
            return fallback('insufficient',lang)
        if not guide and not card and launch_readiness_query(q):
            return fallback('clarification',lang)
        sources=guide or ([{**source,'text':card['answer']} for source in card['sources']] if card else r.search(q,3))
        return {'status':'retrieval_only','answer':'Evidence preview only — no generated answer.','sources':sources,**({'diagnostics':{'query_variants':variants(q),'route':'guide' if guide else card['answer_origin'] if card else 'ranker'}} if a.diagnose else {})}
    def show(q,history=None):
        result=answer(q,history)
        if a.json:print(json.dumps(result,ensure_ascii=False));return result
        print('\n'+result['answer']);print('Status:',result['status']);print('Origin:',result.get('answer_origin','policy_or_retrieval'))
        for s in result.get('sources',[]):
            print(f"- {s.get('id','')} | {s.get('title','')} | page {s.get('page','')} | {s.get('url','')}")
            if a.retrieve_only:print(s.get('text','')[:500])
        if a.diagnose:print('Diagnostics:',json.dumps(result.get('diagnostics',{}),ensure_ascii=False,indent=2))
        return result
    if a.query is not None:show(a.query);return
    if a.browser:
        from abkhas_browser import serve
        serve(answer,a.port)
        return
    print('Abkhas RAG ready. /exit to quit, /new for a new conversation. Nothing is saved after you quit.')
    history=[]
    while True:
        try:q=input('\nAbkhas > ')
        except (EOFError,KeyboardInterrupt):break
        if q.strip()=='/exit':break
        if q.strip()=='/new':history=[];continue
        result=show(q,history)
        history=(history+[{'role':'user','content':q},{'role':'assistant','content':result['answer']}])[-4:]
if __name__=='__main__':main()
