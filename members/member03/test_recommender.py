"""Checks the recommendation rules. Run it with: python test_recommender.py"""
import recommender as R

table = R.priority_table()


def founder(skills=(), hours=20, capital=100000, experience=()):
    return {'skills': list(skills), 'hours_per_week': hours, 'capital_sar': capital, 'experience': list(experience), 'interests': []}


def fit(code, person):
    return R.founder_fit(code, person)['score']


# more skills, time or money never lowers the fit
for code in R.NAME:
    for person in [founder(), founder(['تطوير ويب']), founder(['محاسبة'], 40, 300000, ['ACC'])]:
        assert fit(code, {**person, 'hours_per_week': 40}) >= fit(code, person)
        assert fit(code, {**person, 'capital_sar': person['capital_sar'] + 50000}) >= fit(code, person)
        for skill in R.SKILLS:
            assert fit(code, {**person, 'skills': person['skills'] + [skill]}) >= fit(code, person)

# the category the founder worked in comes first
for code in R.NAME:
    assert R.recommend(founder(experience=[code]), table=table).code[0] == code

# categories with little data are not recommended unless the founder picks them
assert not R.recommend(founder(), n=16, table=table).weak.any()

# every category has its rules from member 4, each one with a source link
for code in R.NAME:
    rules = R.category_details(code)['rules']
    assert len(rules) and rules['url'].notna().all()

# a complete category has one priority, a missing score gives a range around it
assert (table['priority_min'] <= table['priority']).all() and (table['priority'] <= table['priority_max']).all()
complete = table[~table[[f'{name}_low' for name in R.WEIGHTS]].any(axis=1) & table[list(R.WEIGHTS)].notna().all(axis=1)]
assert (complete['priority_min'] == complete['priority_max']).all()

# categories with a missing score come after the complete ones
assert table['missing'].is_monotonic_increasing

# launch months are whole months or None (member 2 has no months for 7 categories)
for code in R.NAME:
    months = R.category_details(code)['launch_month']
    assert months is None or all(isinstance(m, int) and 1 <= m <= 12 for m in months)

# evidence label follows the data
assert (table['evidence'].eq('supported') == ~table['low_data']).all()
assert (table['evidence'].eq('insufficient') == table['weak']).all()

# advisor.py gives the same fit, so the team has one formula
from advisor import founder_fit
person = founder(['تطوير ويب'], 30, 150000)
for code, name in R.NAME.items():
    assert founder_fit(name, '', person)['score'] == fit(code, person)

print('all checks passed')
