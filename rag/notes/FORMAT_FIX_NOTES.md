# Abkhas RAG — Improvement 2
Based on Abkhas_RAG_Improved. This patch replaces generation_v3.py and engine.py and adds test_format_fix.py.
- Accept fenced JSON and recover literal line breaks/tabs in JSON strings, without inventing citations or repairing truncated objects.
- Reject duplicate keys, unknown citation IDs, missing citations and non-JSON content.
- Request shorter, valid JSON; retry once after final formatting failure with the same evidence.
- Regression fixture reconstructs the failure pattern visible in the user's screenshot; it is not a byte-for-byte capture of the model output.
- 62 tests passed locally. No live Qwen generation was run in this environment. Citation ID validation is not semantic verification.
- No changes to retrieval weights, data, dependencies or integration scope.
Run: python -m pytest -q
Then: python run_assistant.py --offline --diagnose
