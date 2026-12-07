"""Member 3's recommender (members/member03/recommender.py), shaped for the website.
It reads the other members' outputs through ../member01, ../member02 and ../member04."""
import sys
from pathlib import Path

M03 = Path(__file__).resolve().parents[1] / 'members' / 'member03'
sys.path.insert(0, str(M03))
import recommender as rec  # noqa: E402

DIMS = ('gap', 'pain', 'demand', 'regulatory')


def _clean(value):
    # JSON has no NaN; numpy numbers become plain ones
    if value != value:
        return None
    return value.item() if hasattr(value, 'item') else value


def records(df):
    return [{k: _clean(v) for k, v in row.items()} for row in df.to_dict('records')]


class Recommender:
    names = rec.NAME
    skills = rec.SKILLS

    def scores(self):
        """Every category's final scores, keyed by code: the four scores (0-1), their scaled values (0-100) and the priority."""
        out = {}
        for row in records(rec.priority_table()):
            out[row['code']] = {
                'priority': row['priority'], 'level': row['level'], 'evidence': row['evidence'],
                'low_data': bool(row['low_data']), 'weak': bool(row['weak']), 'saudi_products': row['saudi_products'],
                **{d: row[d] for d in DIMS},
                'rel': {d: (None if row[f'{d}_rel'] is None else row[f'{d}_rel'] / 100) for d in DIMS},
                'low': {d: bool(row[f'{d}_low']) for d in DIMS},
            }
        return out

    def details(self, code):
        d = rec.category_details(code)
        return {'complaints': records(d['complaints']), 'launch_month': d['launch_month'], 'rules': records(d['rules'])}

    def classify(self, text):
        probs, similar, status = rec.match_idea(text)
        top = [{'code': c, 'probability': round(float(p), 3)} for c, p in probs.head(3).items()]
        return {'status': status, 'category': top[0]['code'] if status == 'classified' else None,
                'confidence': top[0]['probability'], 'categories': top, 'similar': records(similar)}

    def recommend(self, founder):
        result = []
        for row in records(rec.recommend(founder)):
            fit = rec.founder_fit(row['code'], founder, founder.get('idea', ''))
            result.append({
                **{k: row[k] for k in ('code', 'category', 'priority', 'level', 'evidence', 'fit', 'total', 'saudi_products', 'mine')},
                'fit_parts': fit['parts'],
                'missing_roles': [{'role': r['role'], 'salary': float(r['salary'])} for r in fit['missing'] if r['when'] == rec.START],
                'monthly_cost': _clean(fit['monthly_cost']),
                'months_covered': round(min(fit['months'], 99), 1),
            })
        return result

    def warm(self):
        rec.match_idea('نظام فواتير للمطاعم')  # loads the language model, so the first visitor does not wait
