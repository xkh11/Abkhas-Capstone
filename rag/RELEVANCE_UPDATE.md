# Improvement 4 — relevance and numeric checks
Apply on top of Improvement 3 in Abkhas_RAG_Standalone; this ZIP is not a full project. Back up the files before replacing them.
- Bilingual rule-based scoped retrieval for VAT registration and cross-border personal data transfers. Other queries retain the trained ranker. Scoped retrieval uses reciprocal-rank fusion of BM25/TF-IDF scores, with a boost for registration-type-specific monetary evidence. No model retraining or new answer templates.
- Default text generation rejects off-topic citations, unsupported numbers, missing currency and mismatched registration thresholds for supported intents. Historical VAT threshold amounts are excluded by a limited date-pattern heuristic. These are conservative heuristics, not general semantic entailment or legal verification; legacy JSON does not gain these answer checks.
- 90 software tests passed, including corpus-based retrieval and simulated wrong-generation tests. Real Qwen generation not tested here.
- Development replay (35 answerable questions): Hit@3 65.7%, Hit@30 91.4%, MRR .53546; previously 65.7%, 94.3%, .5378. This is a small regression at larger k, not a global accuracy improvement. No independent final test.
- Current knowledge base unchanged. No API or website integration.
