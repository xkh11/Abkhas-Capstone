# Member 3: recommendation (Abkhas AI capstone)

Abkhas AI ranks 16 categories of business software by how much the Saudi market needs a local product, then recommends the best ones for a founder. This folder is member 3's part: the priority ranking, the founder fit, and the idea model. The team answers in Arabic (Saudi dialect).

## Rules
- Real sourced data only. Never make up data, scores, salaries or ideas.
- Do not clean the data here. Cleaning is done by the team in notebook 01 (`outputs/clean/`).
- `recommender.py` is the one source of the logic. The notebook and the app import it. `final_data/code/advisor.py` has an older copy of the fit logic: do not use it for results.
- Notebooks are in English, with short cells, short lowercase comments and plain scikit-learn.

## Files
- `03_recommendation.ipynb`: trains and tests the idea model, builds the priority table, saves `outputs/m03/`
- `recommender.py`: all the functions (see below)
- `test_recommender.py`: rule checks, run `python test_recommender.py`
- `api.py`: FastAPI for the app (`uvicorn api:app`), checked by `python test_api.py`
- `outputs/m03/`: `idea_model.joblib`, `embeddings.npz` (MiniLM vectors cache), `priority.csv`, charts
- `final_data/code/roles.csv`: roles and monthly salaries (8 of 16 from the ZenHR salary guide, `salary_verified`)

This folder has only the data it reads: `final_data/categories.csv`, `final_data/code/`, `outputs/clean/products.csv` and `product_categories.csv`. Run everything from this folder.

## Priority
priority = 0.30 gap + 0.25 pain + 0.30 demand + 0.15 regulatory. Each score is scaled from 0 to 1 across the 16 categories first, so each one counts with its full weight. Shown 0 to 100.
- A missing score gives its weight to the others.
- `missing` = a score is empty, so the priority is a guess (`priority_min` to `priority_max`).
- `low_data` = any score is missing or flagged as little data by its member. A flagged score still counts in the priority.
- `weak` = 2 or more scores have little data. Weak categories are recommended only if the founder picked them.
- `level`: top third high, middle medium, bottom low.
- The table and the recommendations put categories with all four scores first (sorted by `missing`, not `low_data`).
- The score ranks categories. It is not a chance of success.

Score files go in `scores/` as `gap.csv`, `pain.csv`, `demand.csv`, `regulatory.csv`. Each has the 16 codes once (from `final_data/categories.csv`, column `code_reference_only`) and the columns `code`, `score` (0 to 1, empty if unknown) and `low_data` (True/False). `load_score` rejects a file with wrong codes or scores out of range. They are copies of the members' outputs (`../member01/outputs/`, `../member02/`, `../member04/outputs/`). After a member changes a file, copy it here and re-run the notebook, or run `python run_all.py` from the merge folder (copy scores, member 3 notebook, both tests; members 1, 2 and 4 ran in Colab).

## Functions in recommender.py
```python
founder = {'skills': ['تطوير ويب'], 'hours_per_week': 20, 'capital_sar': 100000,
           'experience': ['ACC'], 'interests': ['HR']}   # experience and interests are category codes
```
- `priority_table(weights=WEIGHTS, method='scaled')`: one row per category, categories with all four scores first, then by priority. `priority_min`/`priority_max` = the priority if the missing scores were 0 or 1. `evidence` = supported (all four scores), exploratory (one low or missing), insufficient (two or more). `method='raw'` adds the raw scores like the member 4 guide, to compare. `saudi_products` is the number of Saudi competitors (shown only, not in the priority)
- `founder_fit(code, founder, idea='')`: score 0 to 100 (skills, time, money, experience, 25 each) with `parts`, covered and missing roles, monthly cost, months the capital covers. `final_data/code/advisor.py` calls this one, so the team has one formula
- `recommend(founder, n=3)`: the founder's own categories first, then by (priority + fit) / 2
- `match_idea(text)`: category probabilities, the 5 most similar products, and a status: classified, needs_clarification (top probability under 0.25) or out_of_scope (similarity under 0.4)
- `category_details(code)`: top complaints (member 1), best launch months (member 2, None when member 2 has no months) and the rules with source links behind the regulatory score (member 4). Reads `../member01`, `../member02` and `../member04`
- `SKILLS`, `NAME` (code to Arabic name), `WEIGHTS`

## Idea model
One scikit-learn Pipeline: TF-IDF (char 2-5) on the text plus the MiniLM vector (`paraphrase-multilingual-MiniLM-L12-v2`), then LogisticRegression(C=10). Test on 170 unseen products: accuracy 0.806, top 3 0.953, macro F1 0.797. Weakest category: DOC.

## Known limits
- Demand has no Saudi data for 7 categories. Gulf countries have no usable data either, so they stay low_data.
- The model is tested on product descriptions, not real ideas. `evaluation/ideas.csv` waits for 32 ideas from the team.
- 8 of 16 salaries come from Paylab, Robert Walters or Payscale (often the closest title), not from the ZenHR guide. ZenHR does not list these roles.
- The review labels in `final_data/gold_labels/` were not checked by people.
