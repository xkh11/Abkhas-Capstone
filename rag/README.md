# Abkhas RAG — Standalone release candidate

Independent local CLI, based on V3 Stage 12 with all API/server files removed. Existing 1,718 chunks, 11 curated cards and trained pairwise LR ranker preserved. New uploads are not yet indexed. No LoRA adapter is included; Qwen base is downloaded on first use. Not a production-certified or independently evaluated final model.

## macOS / Linux (Python 3.11 or 3.12 recommended; 3.13 tested for retrieval)
Extract ZIP, open its folder in VS Code, and run in Terminal:
```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pytest -q
python run_assistant.py --retrieve-only
```
Enter a question, or /exit. This mode shows retrieved evidence, not generated answers.

## Full RAG
```bash
python -m pip install -r requirements-llm.txt
python run_assistant.py
```
First run needs internet to download public Qwen2.5-1.5B-Instruct weights. No inference API or credentials required. Generation is local. Apple Silicon MPS and CUDA selected automatically if available; use `--device cpu` if acceleration fails. CPU float32 uses more memory and is slower. After downloading, `python run_assistant.py --offline` prevents model loading from the network. For one question use `--query 'ما شروط التسجيل في ضريبة القيمة المضافة؟'`. An optional approved adapter can be loaded with `--adapter PATH` after installing PEFT.

## Check behavior
Try: `كيف أسوي الكبسة؟`, `هل أنا مؤهل؟`, `كيف أسس شركة ذات مسؤولية محدودة؟`, `What is Kafalah?`, `ما شروط نقل البيانات الشخصية خارج المملكة؟`. First two exercise routing, exact FAQ matches may bypass Qwen, and the last tests the actual retrieval/generation path. Check citations against original sources. The browser and terminal keep the last four messages in memory so follow-up questions make sense; the conversation only helps rewrite the question and is never used as evidence. Nothing is written to disk, and nothing is trained on queries. Avoid entering sensitive information; local terminal/environment may have independent logging.

## Evidence and limits
`tests_standalone.log`: unit tests, including mock generation, not actual Qwen quality. `smoke_retrieval.log`: actual retrieval smoke test. `replay_run.log`: development retrieval replay. Qwen dependencies and weights unavailable in the packaging environment; real generation and GPU/MPS were not tested. Citation IDs are checked, not semantic entailment. Curated FAQ has a 30-day date guard; historical regulatory corpus needs currency review. Standalone is stateless, not a multi-turn advisor. No private data, website, API or investor integration. `TRAINING.md` describes the unapproved LoRA training workflow, which is optional for this local smoke test. Some old experimental training scripts are retained for reference and need the original datasets; they are not required for runtime. Do not load untrusted joblib files.

## Improvement 1 — 2026-12-06
This incremental release keeps the original 1,718 indexed chunks, 11 curated cards and trained ranker unchanged. It adds a narrow English-to-Arabic cross-border personal-data query bridge, aspect-based retrieval for broad transfer questions, and one bilingual procedural evidence summary from page 2 of the user-supplied Ministry of Commerce LLC guide (version 1, updated 2025-05-29; current procedure not independently reverified). It does not ingest the other uploaded documents or retrain the model. The guide is evidence supplied to the LLM, not a hardcoded chatbot response. Exact FAQ matching remains for narrow questions. The prompt allows supported partial answers, and the parser accepts a single fenced JSON object while continuing to reject unknown citation IDs. Semantic citation verification and legal-version reconciliation remain outstanding.

To update an existing Standalone installation without recreating its virtual environment, exit the assistant, extract `Abkhas_RAG_Update.zip` into the existing project root (replace files), then run:
```bash
python -m pytest -q
python run_assistant.py --offline --diagnose
```
For diagnostics without loading Qwen:
```bash
python run_assistant.py --retrieve-only --diagnose --query 'What are the requirements for transferring personal data outside Saudi Arabia?'
```
Diagnostic mode prints query rewrites, retrieved IDs and raw generation, plus rejection reasons: `model_declared_insufficient`, `malformed_json`, `invalid_schema`, `invalid_status`, `unknown_evidence_id`, or `no_evidence_fits`. `accepted_ids_only` does not establish factual correctness. Diagnostics are opt-in and not written to disk by the program; terminal scrollback may retain them. Do not enter confidential data. The guide route is intentionally limited to general incorporation procedure questions, not fees, eligibility, licensing or individual cases.

Verified in packaging environment: 53 tests passed (including mocked generation), development replay unchanged at Hit@3 23/35 = 65.7%, MRR 0.5378, Hit@30 33/35 = 94.3%. Targeted English personal-data transfer probes now retrieve relevant transfer regulations rather than unrelated cybersecurity documents. The LLC procedure query now retrieves the supplied guide. These probes were used to design the changes, not independent test results. Real Qwen generation was not rerun here because Transformers is unavailable. `targeted_retrieval_probes.json` compares the old base ranker with the revised evidence path; the old ranker alone is not equivalent to the entire old FAQ/generation pipeline. `improvement_cli.log` contains actual retrieval-only results. Use the existing downloaded Qwen weights on your Mac to test the revised full pipeline. Do not approve the release for production before independent end-to-end evaluation and current-source checks.

## API mode (Qwen 27B without a local GPU) — 2026-12-06
Retrieval, routing, the FAQ, citation checks and fallbacks run locally as before; only generation goes to an OpenAI-compatible API. No torch or transformers needed: `requirements.txt` is enough.

Windows PowerShell, from this folder:
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pytest -q
$env:OPENROUTER_API_KEY = "<your key>"      # type it yourself; never commit it
python run_assistant.py --api-base https://openrouter.ai/api/v1 --api-model qwen/qwen3.6-27b --browser
```
Local server instead (LM Studio, no key): `--api-base http://localhost:1234/v1 --api-model <name shown in LM Studio>`.

Generation settings (defaults chosen for grounded answers): `--temperature 0.5`, `--top-p 0.8`, `--reasoning off` (faster and cheaper; thinking tokens are billed), `--max-tokens 2000` (4096 with `--reasoning low`). The fact-check call uses fixed settings: temperature 0, no reasoning, 200 tokens. Evidence sent to the model is capped at about 6000 tokens. Greetings and thanks get one short model call with no retrieval. On OpenRouter reasoning maps to `reasoning.effort` (`none` when off, its text excluded from the answer); on LM Studio/vLLM to `chat_template_kwargs.enable_thinking`; any `<think>` block is removed. The evidence budget uses an approximate token count (about 2.5 characters per token). `test_api_llm.py` checks the request settings against a fake server; a real-model quality evaluation has not been run.
