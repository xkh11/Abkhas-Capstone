# Asks the held-out ZATCA FAQ questions and saves the raw answers for grading.
import json, sys, time
from pathlib import Path
import run_acceptance as ra
from api_llm import CHECKER
here = Path(__file__).parent
# usage: python run_heldout.py [questions file] [output file]
src = sys.argv[1] if len(sys.argv) > 1 else 'heldout_zatca.json'
dst = sys.argv[2] if len(sys.argv) > 2 else 'heldout_raw.json'
data = json.loads((here / src).read_text(encoding='utf-8'))
key = ra.api_key(); r = ra.Retriever()
a = ra.PublicAssistant(r, ra.ApproxTokenizer(), ra.make_generator(ra.BASE, ra.MODEL, key), protocol='text', checker=ra.make_generator(ra.BASE, ra.MODEL, key, **CHECKER))
emb = ra.Embedder(ra.BASE, key); a.enable_dense(emb)
out = []
for item in data['items']:
    t = time.time(); x = a.answer({'query': item['q']})
    out.append(dict(item, status=x['status'], origin=x.get('answer_origin'), seconds=round(time.time() - t, 1), answer=x['answer'], sources=[s['id'] for s in x['sources']]))
    print(item['id'], x['status'], [s['id'] for s in x['sources']], flush=True)
(here / dst).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
