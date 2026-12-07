# Hur design (project advisor)

Written 7 Dec 2026. Built 8 Dec 2026 (steps 1, 2, 3, 4 and 5 below are done; tests in `rag/test_hur.py`).

## What Hur does
The user describes an idea. Hur tells them:
1. how the category scores in Abkhas's model,
2. which obligations apply, in order, with the authority, the fee, the time and the link,
3. which support programmes fit,
4. the next steps until launch, plus a good launch month.

Shaheen stays general. Hur covers only the user's own project.

## What the site already sends
- `site/js/pages/analysis.js` mounts Hur with `role: "hur"` and
  `context: () => ({ category: code, category_name: cn })`.
- `backend/main.py` receives `context` but does not pass it on (see its comment).
- `site/js/pages/idea.js` (`read()`) holds the idea form:
  - text: `name`, `desc`, `problem`, `features`, `notes`
  - `category`, `customers[]`
  - `details`: `capital`, `hours`, `timeline`, `tech[]`, `biz[]`, `risk`, `city`, `stage`

## Data Hur uses
| Source | What | Status |
|---|---|---|
| `rag/model_cards.json` | `MODEL_<code>`: priority, dimensions, complaints, rules, launch months | ready |
| `rag/official_faq.json` | VAT, CR, trade name, IP, Qiwa, SDB, Kafalah, Monsha'at | ready |
| `site/js/data.js` `obligations` | 10 steps: name, authority, fees, duration, when, url, official, status | to turn into cards |
| `site/js/data.js` `programs` | 5 programmes: offers, eligibility, deadline | to turn into cards |

The obligations data is not all official:
- Steps 3, 5, 6, 7 and 9 have `official: false`.
- Several fees and times say "مصادر غير رسمية" or "يتطلب تحقق".
- Hur must copy these labels as they are and never fill in a number that is missing.

## Changes (smallest set)
1. **`rag/build_site_cards.py` (new):** reads `obligations` and `programs` from `data.js` and writes
   `rag/site_cards.json`, one card per step or programme.
   - `evidence_type: 'abkhas_site_requirement'`
   - The card text keeps the fee and time exactly as written, with their labels.
   - It adds "مصدر غير رسمي" when `official` is false.
2. **`rag/engine.py`:**
   - Accept a new request key `idea_profile`, using only these fields:
     - `category`, `stage`, `city`, `capital`, `timeline`, `biz`, `customers`
     - `desc`/`problem` cut to 500 characters
   - Never store or log the idea text.
   - When `role == 'hur'`:
     - always add `MODEL_<category>` and the obligation cards to the pool;
     - add the category name to the question before routing.
3. **`backend/main.py`:** for `role == 'hur'`, pass `context` on as `idea_profile` after trimming it
   to the fields above.
4. **`site/js/pages/analysis.js`:** `context()` also sends the saved idea fields above, if the user
   filled the idea form.
5. **`rag/grounded_text.py`:** one SYSTEM rule for `abkhas_site_requirement`:
   - list steps in order;
   - keep fees, times and the "غير رسمي / يتطلب تحقق" labels;
   - say "يحتاج تحقق من الجهة" when a value is missing.

## Answer shape for "حلل فكرتي"
1. Fit: the category's rank and level, its weak dimension, top complaint (from `MODEL_<code>`).
2. Obligations: numbered steps, each with authority, fee, time and link; unverified ones flagged.
3. Support: programmes whose eligibility matches the stage.
4. Next steps and launch month.
5. The note that model numbers are an estimate, not official figures.

## Tests to add
- Site cards build: 10 steps + 5 programmes, labels kept.
- Fees and times match `data.js` exactly.
- `idea_profile` keeps only allowed fields and is not in logs.
- Hur's answer cites `MODEL_<code>` and at least one obligation card.
- Missing fee gives "يحتاج تحقق" and not a number.
- Old forbidden keys (`project_id`, `user_context`...) are still refused.

## Out of scope for 10 Dec
- Saving projects in Supabase (the user will do it later).
- A cost total or a timeline chart: the data has too many missing values.
