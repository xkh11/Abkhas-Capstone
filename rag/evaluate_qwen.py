"""Offline development evaluation; no final test, no automatic correctness claims."""
import argparse,csv,json,time
from pathlib import Path
from engine import Retriever,PublicAssistant
from generation_v3 import pack,messages,validate
ROOT=Path(__file__).parent

def evaluate(rows,retriever,tokenizer,generate):
    engine=PublicAssistant(retriever,tokenizer,generate)
    docs={r.chunk_id:dict(id=r.chunk_id,text=r.original_text,title=r.title,url=r.source_url,page=r.page_start,legal_status=r.legal_status) for r in retriever.ch.itertuples()}
    for row in rows:
        q=row['question'];lang=row['language'];gold=[i.strip() for i in row['gold'].split('|') if i.strip()];
        # Oracle is only meaningful if known answerable and all referenced IDs resolve.
        for mode in ('retrieved','oracle'):
            if mode=='oracle' and (row['answerable']!='1' or not gold or not all(i in docs for i in gold)):continue
            start=time.monotonic()
            if mode=='retrieved':result=engine.answer({'query':q,'language':lang})
            else:
                ev=pack(tokenizer,q,[docs[i] for i in gold],lang)
                if set(gold)!={x['id'] for x in ev}:continue
                result=validate(generate(messages(q,ev,lang)),ev,lang)
            yield dict(qid=row['qid'],language=lang,mode=mode,question=q,answerable=row['answerable'],reference_answer=row['reference_answer'],gold=row['gold'],status=result['status'],answer=result['answer'],sources=json.dumps(result.get('sources',[]),ensure_ascii=False,default=str),seconds=round(time.monotonic()-start,3),human_correctness='',human_faithfulness='',human_completeness='',human_citation_support='',human_review_notes='')

def main():
    p=argparse.ArgumentParser();p.add_argument('--model',default='Qwen/Qwen2.5-1.5B-Instruct');p.add_argument('--adapter');p.add_argument('--out',required=True);a=p.parse_args()
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM
    if not torch.cuda.is_available():raise RuntimeError('GPU required for this evaluation configuration')
    tok=AutoTokenizer.from_pretrained(a.model,trust_remote_code=False);model=AutoModelForCausalLM.from_pretrained(a.model,trust_remote_code=False,torch_dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16).to('cuda').eval()
    if a.adapter:
        from peft import PeftModel
        model=PeftModel.from_pretrained(model,a.adapter).eval()
    def generate(m):
        ids=tok.apply_chat_template(m,tokenize=True,add_generation_prompt=True,return_tensors='pt').to(model.device)
        with torch.inference_mode():out=model.generate(ids,max_new_tokens=512,do_sample=False,pad_token_id=tok.eos_token_id)
        return tok.decode(out[0,ids.shape[-1]:],skip_special_tokens=True)
    with open(ROOT/'development_val.csv',encoding='utf-8-sig') as f:rows=list(csv.DictReader(f))
    with open(a.out,'x',encoding='utf-8-sig',newline='') as f:
        w=None
        for row in evaluate(rows,Retriever(),tok,generate):
            if w is None:w=csv.DictWriter(f,fieldnames=row.keys());w.writeheader()
            w.writerow(row);f.flush()
if __name__=='__main__':main()
