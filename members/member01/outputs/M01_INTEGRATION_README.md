# M01 Integration README

All category tables join on `code` (16 values from categories.csv). Label status: machine-assisted reference labels (no independent human verification).

## Member 03
| file | columns to use | meaning | range | missing / low confidence |
|---|---|---|---|---|
| gap.csv | code, score, low_data, confidence | **revised** gap score (meaning changed vs previous version: partial match = 0.5 gap, evidence-filtered features). Old formula kept in `score_original` | 0-1 | NaN = no evidence; low_data=True or confidence=low -> show as "limited data" |
| pain.csv | code, score, n_valid, low_data, confidence | share of valid reviews that are negative (stars<=2) AND a local need (LR (char)) | 0-1 | low_data when <100 valid reviews or one product >60% of reviews |
| embeddings_products.npy + product_ids.csv | row i = product i | sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2 (384-d, normalized) | cosine -1..1 | only comparable products |

Example gap row: `{'code': 'HR', 'score': 0.049758454106280194, 'score_original': 0.024396135265700485, 'low_data': False, 'confidence': 'medium'}`
Example pain row: `{'code': 'HR', 'score': 0.006900517538815411, 'n_valid': 1739, 'low_data': False, 'confidence': 'medium'}`

## Member 04
| file | use |
|---|---|
| top_complaints.csv | top 3 negative aspects per category — exploratory |
| gap_pairs.csv | foreign product -> closest Saudi product; `semantic_match` strong/moderate/weak (similarity of descriptions, not proven same functions); `coverage_level` = same values (old name kept) |
| feature_gap_status.csv | per category x feature: counts, shares, gap_status, confidence |
| category_findings.csv | one row per category summary |
| localization_cases.csv | evidence cases (feature evidence + review link or "No Direct Review Evidence") |

Matching model (best CV): mpnet. Model used in outputs: mpnet. Integration embeddings: MiniLM.
