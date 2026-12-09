# Abkhas RAG incremental improvement
- Original software tests: 48; new tests: 5; total passing: 53.
- Development replay (35 answerable queries): unchanged Hit@3 65.7%, MRR 0.5378, Hit@30 94.3%.
- Targeted retrieval probes: three English cross-border personal-data questions now retrieve the relevant document family; the two general LLC establishment questions retrieve the dated official guide summary.
- Root cause confirmed for the original English transfer question: original top three were D06 cybersecurity chunks, not transfer rules. Revised top three: D03_0001, D04_0002, D04_0011. This demonstrates better retrieval relevance, not correctness of a generated answer or reconciliation of legal versions.
- New opt-in `--diagnose` traces raw model output and schema/ID rejection reasons; never use it with personal or confidential data.
- Existing ranker weights and CSV unchanged; no LoRA training, API, or website. Only one supplemental procedural evidence item has been added. No Qwen run was possible in the packaging environment. Other new data, full bilingual retrieval improvement, and independent quality evaluation remain pending.
