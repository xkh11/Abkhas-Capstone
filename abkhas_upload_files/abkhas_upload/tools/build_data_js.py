"""Rebuilds the team results inside site/js/data.js from the members' latest outputs.

site/js/data.js is the copy the site uses when it is opened without the server. Run this after any member
updates their outputs, from the repo root:

    python tools/build_data_js.py            # writes site/js/data.js
    python tools/build_data_js.py --check    # only reports what would change

What it refreshes (from members/):
  - each category's final scores: gap, pain, demand, regulatory, priority, level, reliability, low-data flags
    (member03/outputs/m03/priority.csv)
  - gap and pain details: products, reviews, top complaints, closest foreign/Saudi pairs (member01/outputs)
  - demand: growth, best launch months, 12-month forecast, the model comparison (member02)
What it keeps as it is: market data (products, competitors, regulations text, trends history, programs),
member01/03/04 model tables, and the RAG numbers, because their source files are not in the repo.
"""
import argparse
import json
import math
import sys
from datetime import date
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_JS = ROOT / 'site/js/data.js'
M = ROOT / 'members'
VAR = 'window.ABKHAS_DATA'

ASPECT_EN = {'أعطال وبطء': 'Bugs & slowness', 'الدعم الفني': 'Technical support', 'الدخول والتحقق': 'Login & verification',
             'اللغة العربية': 'Arabic language', 'سهولة الاستخدام': 'Ease of use', 'خاصية ناقصة': 'Missing feature',
             'السعر والاشتراك': 'Price & subscription', 'التكامل مع أنظمة ثانية': 'Integration',
             'الفوترة والأنظمة السعودية': 'Saudi invoicing & rules', 'الخصوصية والاستضافة': 'Privacy & hosting'}
DIMS = [('gap', 'gap'), ('pain', 'pain'), ('demand', 'demand'), ('reg', 'regulatory')]


def num(v, d=3):
    if v is None or (isinstance(v, float) and math.isnan(v)) or pd.isna(v):
        return None
    return round(float(v), d)


def read(path):
    return pd.read_csv(M / path, encoding='utf-8-sig')


def load_data_js():
    s = DATA_JS.read_text(encoding='utf-8')
    return s.split('\n', 1)[0], json.loads(s[s.index('{'):s.rstrip().rstrip(';').rindex('}') + 1])


def build(D):
    prio = read('member03/outputs/m03/priority.csv').set_index('code')
    gap = read('member01/outputs/gap.csv').set_index('code')
    pain = read('member01/outputs/pain.csv').set_index('code')
    topc = read('member01/outputs/top_complaints.csv')
    pairs = read('member01/outputs/gap_pairs.csv')
    dem = read('member02/demand.csv').set_index('code')
    launch = read('member02/launch_month.csv').set_index('code')
    fc = read('member02/forecasts.csv')
    res02 = read('member02/m02_results.csv')
    cfg02 = json.loads((M / 'member02/m02_config.json').read_text(encoding='utf-8'))

    old = D['team']['scores']
    scores = {}
    for code in prio.index:
        r, g, p = prio.loc[code], gap.loc[code], pain.loc[code]
        mine = pairs[pairs['code'] == code]
        f = fc[fc['code'] == code]
        s = {
            **{k: num(r[c]) for k, c in DIMS},
            'rel': {k: num(r[f'{c}_rel'] / 100) if not pd.isna(r[f'{c}_rel']) else None for k, c in DIMS},
            'low': {k: bool(r[f'{c}_low']) for k, c in DIMS},
            'priority': int(r['priority']), 'priority_min': int(r['priority_min']), 'priority_max': int(r['priority_max']),
            'level': {'medium': 'mid'}.get(r['level'], r['level']),
            'low_data': bool(r['low_data']), 'weak': bool(r['weak']), 'evidence': r['evidence'],
            'm01': {'n_foreign': int(g['n_foreign']), 'n_saudi': int(g['n_saudi']),
                    'uncovered': num(g['uncovered_share']), 'feature_gap': num(g['feature_gap']),
                    'n_reviews': int(p['n_valid']), 'n_local_negative': int(p['n_local_negative']),
                    'top_product_share': num(p['top_product_share'], 2)},
            'top_complaints': [{'ar': a, 'en': ASPECT_EN.get(a, e), 'n': int(n)}
                               for a, e, n in topc[topc['code'] == code][['aspect', 'aspect_en', 'n']].values],
            'uncovered_products': mine[mine['semantic_match'] == 'weak'].sort_values('max_sim')['foreign_name'].head(5).tolist(),
            'closest_pairs': [{'foreign': a, 'saudi': b, 'sim': num(x)} for a, b, x in
                              mine.sort_values('max_sim', ascending=False)[['foreign_name', 'best_saudi_name', 'max_sim']].head(3).values],
            'reg_dims': old.get(code, {}).get('reg_dims'),  # member04's C/L/S split is not in the repo outputs
            'm02': None if f.empty else {
                'growth': num(dem.loc[code, 'growth_pct'], 1), 'reliability': dem.loc[code, 'reliability_level'],
                'best': int(launch.loc[code, 'best_month']), 'second': int(launch.loc[code, 'second_month']),
                'forecast': [{'m': m, 'v': num(v, 1), 'lo': num(lo, 1), 'hi': num(hi, 1)}
                             for m, v, lo, hi in f[['month', 'predicted_interest', 'lower_bound', 'upper_bound']].values]},
        }
        scores[code] = s

    for cat in D['categories']:
        s = scores[cat['code']]
        cat['demand'] = None if s['m02'] is None else {'growth': s['m02']['growth'], 'score': s['demand'],
                                                       'best': s['m02']['best'], 'second': s['m02']['second']}

    D['team']['scores'] = scores
    D['team']['members']['m02'] = {
        'models': [{'name': r['model'], **{k: num(r[k], 2) for k in ('val_mae', 'val_rmse', 'val_r2', 'test_mae', 'test_rmse', 'test_r2')},
                    'test_h12': num(r['bt_test_mae_h12'], 2), 'selected': bool(r['selected'])} for _, r in res02.iterrows()],
        'chosen': cfg02['selected_model'], 'series': int(fc['code'].nunique()),
        'coverage': cfg02.get('interval_test_coverage'), 'forecast_months': cfg02.get('forecast_months')}
    D['team']['updated'] = D['generated'] = date.today().isoformat()
    return D


def summary(before, after):
    out = []
    for code, s in after['team']['scores'].items():
        b = before['team']['scores'].get(code, {})
        if b.get('priority') != s['priority']:
            out.append(f"  {code}: priority {b.get('priority')} -> {s['priority']}")
    out.append(f"  m02 chosen model: {before['team']['members']['m02'].get('chosen')} -> {after['team']['members']['m02']['chosen']}")
    return '\n'.join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true', help='report changes without writing')
    args = ap.parse_args()
    header, D = load_data_js()
    before = json.loads(json.dumps(D))
    after = build(D)
    print('Changes:\n' + summary(before, after))
    if args.check:
        return
    header = f'/* Market data from final_data_v5 + team results rebuilt from members/ by tools/build_data_js.py ({after["generated"]}). Do not edit by hand. */'
    DATA_JS.write_text(f'{header}\n{VAR} = ' + json.dumps(after, ensure_ascii=False) + ';\n', encoding='utf-8')
    print(f'wrote {DATA_JS.relative_to(ROOT)}')


if __name__ == '__main__':
    sys.exit(main())
