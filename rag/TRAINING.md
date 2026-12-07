# Abkhas RAG V3 — Stage 11 (GPU preparation)

Preserves Stage 10 engine, public corpus and trained ranker. Checksums verified. No new model training, no final test access, no private data. This package adds a review workflow and a development generation evaluator, not a trained Qwen adapter.

## Before GPU training
`team_review.csv` contains 101 candidate question families from the Stage 6 draft, using eight corrected Stage 7 supported examples in place of the corresponding drafts. All rows start pending. Read the question, original evidence and proposed answer; check conditions, scope, numbers, citations, language and source validity. Fill `decision` (approve/reject/pending), `reviewer`, `approved_answer` and `approved_ids` (pipe-separated IDs). Do not approve automatically. Evidence text is provided for review; the builder uses the original immutable examples, not edited evidence cells. If evidence is missing or incorrect, reject and revise the source examples in a separate version. Human review remains necessary. No actual user conversations are permitted.

```bash
python -m pytest -q
python prepare_review.py build team_review.csv approved_data
```
The builder requires at least 20 approved families (pilot safety floor, not a sufficient sample-size claim). It separates families and connected groups of shared evidence IDs into train and validation, generates a supported and empty-context example per approved family, and refuses insufficient group separation. The validation subset is for tuning loss, not final evaluation. A synthetic unit-test fixture exercises approval and split paths; it is not genuine approval. If all 101 are approved, up to 202 examples are possible. Evidence IDs are exact-match groups, not a guarantee against overlapping semantic content or related legal provisions. Review coverage and bilingual balance before running. Empty context is a simple contrast, not sufficient training for partial or conflicting evidence.

## GPU commands (after approval)
Use a separate environment with Python 3.11/3.12, CUDA-compatible PyTorch and the required dependencies. Versions in requirements.txt are inherited from Stage 10; verify environment compatibility before training. Start with baseline evaluation; use the same checkpoint and generation settings after LoRA.
```bash
pip install -r requirements.txt -r requirements-gpu.txt
python evaluate_qwen.py --out baseline_dev.csv
python train_lora.py --train approved_data/train.jsonl --validation approved_data/validation.jsonl --out adapter
python evaluate_qwen.py --adapter adapter --out lora_dev.csv
```
The evaluator uses the original V2 validation split (43 queries, 35 answerable, 8 unanswerable), already used in development. It runs the full public assistant and, where all gold evidence fits the context budget, an oracle condition. Oracle rows that cannot fit are omitted; report their count when analyzing. Its output includes answers, source metadata, latency and blank human-review fields. Compare matched questions and evaluate substantive correctness, faithfulness, completeness and citation support manually. Gold IDs may not all be required or sufficient. No automated score is presented as correctness. The final independent evaluation is not included. Do not use these development questions as training data. No real GPU evaluation was executed here; CUDA unavailable and Transformers/PEFT missing. Do not deploy until actual generation evaluation and security tests are completed.

## Tests
See tests.log. The generation evaluation path was tested with a fake model only. Existing unit tests do not establish factual correctness or cross-account security. Public-only assistant remains unchanged; project advisor authorization and privacy infrastructure remain separate work.
