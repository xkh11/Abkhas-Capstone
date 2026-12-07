"""Offline LoRA runner. Requires explicit team-reviewed train and validation JSONL.
No private/production data; no final test access; no remote logging.
"""
import argparse,json,os
from pathlib import Path

def load_approved(path):
    rows=[json.loads(l) for l in Path(path).read_text().splitlines() if l.strip()]
    if not rows: raise ValueError('Empty dataset')
    for r in rows:
        if r.get('review_status')!='team_approved' or r.get('provenance')!='public_document_training_only' or not r.get('reviewer') or not r.get('family_id'): raise ValueError('Unapproved example or provenance')
        m=r['messages']; assert [x['role'] for x in m]==['system','user','assistant']
        u=json.loads(m[1]['content']); a=json.loads(m[2]['content']); ids={x['id'] for x in u['evidence']}
        if a['status']=='answered':
            if not a['answer'].strip() or not a['evidence_ids'] or not set(a['evidence_ids'])<=ids: raise ValueError('Invalid answer evidence')
        elif a['status']!='insufficient' or a['answer'] or a['evidence_ids']: raise ValueError('Invalid abstention target')
    return rows

def split_check(tr,va):
    if {r['family_id'] for r in tr}&{r['family_id'] for r in va}: raise ValueError('Question family overlap')

def encode(tokenizer,row,max_length):
    m=row['messages']; prefix=tokenizer.apply_chat_template(m[:-1],tokenize=True,add_generation_prompt=True); full=tokenizer.apply_chat_template(m,tokenize=True,add_generation_prompt=False)
    if full[:len(prefix)]!=prefix or len(full)<=len(prefix): raise ValueError('Template prefix mismatch')
    if len(full)>max_length: raise ValueError('Example exceeds budget; review context rather than truncate')
    return {'input_ids':full,'attention_mask':[1]*len(full),'labels':[-100]*len(prefix)+full[len(prefix):]}

def main():
    p=argparse.ArgumentParser();p.add_argument('--train',required=True);p.add_argument('--validation',required=True);p.add_argument('--out',required=True);p.add_argument('--model',default='Qwen/Qwen2.5-1.5B-Instruct');p.add_argument('--max-length',type=int,default=4096);p.add_argument('--epochs',type=int,default=2);a=p.parse_args()
    tr=load_approved(a.train);va=load_approved(a.validation);split_check(tr,va)
    os.environ['WANDB_DISABLED']='true'
    import torch
    from transformers import AutoTokenizer,AutoModelForCausalLM,Trainer,TrainingArguments,DataCollatorForSeq2Seq,set_seed
    from peft import LoraConfig,get_peft_model
    if not torch.cuda.is_available(): raise RuntimeError('GPU required for this configured run')
    set_seed(42);tok=AutoTokenizer.from_pretrained(a.model);dtype=torch.bfloat16 if torch.cuda.is_bf16_supported() else torch.float16
    train=[encode(tok,r,a.max_length) for r in tr];val=[encode(tok,r,a.max_length) for r in va]
    model=AutoModelForCausalLM.from_pretrained(a.model,torch_dtype=dtype);model.config.use_cache=False
    model=get_peft_model(model,LoraConfig(r=8,lora_alpha=16,lora_dropout=.05,target_modules=['q_proj','v_proj'],task_type='CAUSAL_LM'))
    # Starting configuration, not tuned. No automatic publication.
    args=TrainingArguments(output_dir=a.out,num_train_epochs=a.epochs,learning_rate=1e-4,per_device_train_batch_size=1,per_device_eval_batch_size=1,gradient_accumulation_steps=8,eval_strategy='epoch',save_strategy='epoch',load_best_model_at_end=True,metric_for_best_model='eval_loss',greater_is_better=False,report_to=[],bf16=dtype==torch.bfloat16,fp16=dtype==torch.float16,seed=42)
    trainer=Trainer(model=model,args=args,train_dataset=train,eval_dataset=val,data_collator=DataCollatorForSeq2Seq(tok,label_pad_token_id=-100,pad_to_multiple_of=8));trainer.train();trainer.save_model(a.out);tok.save_pretrained(a.out)
if __name__=='__main__':main()
