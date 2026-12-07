"""Recommendation functions for the notebook and the website.

founder = {'skills': [...], 'hours_per_week': 20, 'capital_sar': 100000, 'experience': ['ACC'], 'interests': ['HR']}
experience and interests are category codes.
"""
import logging
import sys
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'final_data'
CLEAN = ROOT / 'outputs/clean'
OUT = ROOT / 'outputs/m03'
TEAM = ROOT.parent  # the folders of the other members

sys.path.insert(0, str(DATA / 'code'))
from advisor import ROLES, START, required_team

# the team chose these weights
WEIGHTS = {'gap': 0.30, 'pain': 0.25, 'demand': 0.30, 'regulatory': 0.15}

# roles needed later count less
ROLE_WEIGHTS = {START: 1, 'قبل الإطلاق': 0.5, 'بعد الإطلاق': 0.25}

SENTENCE_MODEL = 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2'

# an idea with lower similarity than this is not business software
MIN_SIMILARITY = 0.4

# below this the model is not sure, so we ask the founder for more details
MIN_PROBABILITY = 0.25

SKILLS = sorted(set(role['skill'] for role in ROLES))

categories = pd.read_csv(DATA / 'categories.csv', encoding='utf-8-sig')
NAME = dict(zip(categories['code_reference_only'], categories['category']))


# ----- category priority -----

def load_score(name):
    """Returns the score file and True if it came from the team. If not, we use our provisional score."""
    path = ROOT / 'scores' / f'{name}.csv'
    from_team = path.exists()
    if not from_team:
        path = ROOT / 'scores/provisional' / f'{name}.csv'

    df = pd.read_csv(path, encoding='utf-8-sig')
    df['score'] = pd.to_numeric(df['score'])
    df['low_data'] = df['low_data'].astype(str).str.strip().str.lower().isin(['true', '1', '1.0', 'نعم'])
    df.loc[df['score'].isna(), 'low_data'] = True

    if sorted(df['code']) != sorted(NAME):
        raise ValueError(f'{name}.csv must have each of the 16 codes once')
    if not df['score'].dropna().between(0, 1).all():
        raise ValueError(f'{name}.csv scores must be between 0 and 1')
    return df.set_index('code'), from_team


def priority_table(weights=WEIGHTS, method='scaled'):
    """One row for each category. Categories with all four scores first, then by priority.
    method='raw' adds the scores as they are (the member 4 guide), to compare with."""
    table = pd.DataFrame({'category': NAME})
    low_data = pd.DataFrame(index=table.index)

    for name in weights:
        df, from_team = load_score(name)
        table[name] = df['score']
        low_data[name] = df['low_data']

    # each score goes from 0 to 1 across the categories, so it counts with its full weight
    scaled = table[list(weights)]
    if method == 'scaled':
        scaled = (scaled - scaled.min()) / (scaled.max() - scaled.min())

    # a missing score gives its weight to the others
    weights = pd.Series(weights) / sum(weights.values())
    known = (scaled * weights).sum(axis=1)
    missing = (scaled.isna() * weights).sum(axis=1)
    table['priority'] = (known / (1 - missing) * 100).round().astype(int)

    # the priority if the missing scores were 0 or 1
    table['priority_min'] = (known * 100).round().astype(int)
    table['priority_max'] = ((known + missing) * 100).round().astype(int)

    # 1/3 of the categories are high, 1/3 medium and 1/3 low
    rank = table['priority'].rank(ascending=False, method='min')
    table['level'] = np.select([rank <= 16 / 3, rank <= 32 / 3], ['high', 'medium'], 'low')

    # missing = a score is not there, so the priority is a guess. low_data = a score is there but the member flagged it
    table['missing'] = scaled.isna().any(axis=1)
    table['low_data'] = low_data.any(axis=1)
    table['weak'] = low_data.sum(axis=1) >= 2
    table['evidence'] = np.select([table['weak'], table['low_data']], ['insufficient', 'exploratory'], 'supported')

    # how many Saudi products the founder competes with (shown only, not part of the priority)
    products = pd.read_csv(CLEAN / 'product_categories.csv', encoding='utf-8-sig')
    saudi = products[products['origin'] == 'سعودي'].groupby('code')['product_id'].nunique()
    table['saudi_products'] = saudi.reindex(table.index, fill_value=0)
    table = table.join((scaled * 100).round().add_suffix('_rel')).join(low_data.add_suffix('_low'))

    # categories with all four scores come first. a flagged score keeps its place and shows in evidence
    table = table.sort_values(['missing', 'priority'], ascending=[True, False])
    return table.rename_axis('code').reset_index()


# ----- founder -----

def founder_fit(code, founder, idea=''):
    """Score from 0 to 100. Skills, time, money and experience are 25 points each."""
    team = required_team(NAME[code], idea, founder['skills'])
    covered = [role for role in team if role['covered']]
    missing = [role for role in team if not role['covered']]
    skills = sum(ROLE_WEIGHTS[role['when']] for role in covered) / sum(ROLE_WEIGHTS[role['when']] for role in team)

    # how many months the capital pays the missing roles
    monthly_cost = sum(float(role['salary']) for role in missing if role['when'] == START)
    months = founder['capital_sar'] / monthly_cost if monthly_cost else 12

    time = min(founder['hours_per_week'] / 40, 1)
    money = min(months / 12, 1)
    experience = code in founder['experience']

    return {
        'score': round(25 * (skills + time + money + experience)),
        'parts': {'skills': round(25 * skills), 'time': round(25 * time), 'money': round(25 * money), 'experience': 25 * experience},
        'covered': covered,
        'missing': missing,
        'monthly_cost': round(monthly_cost),
        'months': months,
        'experience': experience
    }


def recommend(founder, n=3, table=None):
    """The categories the founder picked come first, then the best of the others."""
    table = priority_table() if table is None else table.copy()
    table['mine'] = table['code'].isin(founder['experience'] + founder['interests'])

    # we don't recommend a category with little data unless the founder picked it
    table = table[table['mine'] | ~table['weak']].copy()

    table['fit'] = [founder_fit(code, founder, founder.get('idea', ''))['score'] for code in table['code']]
    table['total'] = (table['priority'] + table['fit']) / 2
    table = table.sort_values(['mine', 'missing', 'total', 'priority'], ascending=[False, True, False, False])
    return table.head(n).reset_index(drop=True)


def category_details(code):
    """What the other members found: the top complaints, the best launch month and the rules behind the regulatory score."""
    complaints = pd.read_csv(TEAM / 'member01/outputs/top_complaints.csv', encoding='utf-8-sig')
    months = pd.read_csv(TEAM / 'member02/launch_month.csv').set_index('code')
    details = pd.read_csv(TEAM / 'member04/outputs/regulatory_details.csv', encoding='utf-8-sig').set_index('code')
    evidence = pd.read_csv(TEAM / 'member04/data/evidence.csv', encoding='utf-8-sig').set_index('evidence_id')
    sources = pd.read_csv(TEAM / 'member04/data/sources.csv', encoding='utf-8-sig').set_index('source_id')

    ids = details.loc[code, ['evidence_C', 'evidence_L', 'evidence_S']].dropna().str.split('|').explode()
    rules = evidence.loc[ids].join(sources, on='source_id')
    return {
        'complaints': complaints.loc[complaints['code'] == code, ['aspect', 'n']].reset_index(drop=True),
        # member 2 leaves the months empty for categories with no Saudi data
        'launch_month': [int(m) for m in months.loc[code, ['best_month', 'second_month']].dropna()] or None if code in months.index else None,
        'rules': rules[['dimension', 'statement_ar', 'authority_ar', 'url']].reset_index(drop=True),
    }


# ----- idea -----

@lru_cache(1)
def sentence_model():
    from sentence_transformers import SentenceTransformer
    from transformers.utils.logging import disable_progress_bar
    disable_progress_bar()
    logging.getLogger('huggingface_hub').setLevel(logging.ERROR)
    return SentenceTransformer(SENTENCE_MODEL, device='cpu')


def embed(texts):
    return sentence_model().encode(texts, normalize_embeddings=True, show_progress_bar=False)


@lru_cache(1)
def products():
    """Products that have a description, and their MiniLM vectors."""
    df = pd.read_csv(CLEAN / 'products.csv', encoding='utf-8-sig')
    df = df.dropna(subset=['text_for_nlp']).reset_index(drop=True)
    codes = pd.read_csv(CLEAN / 'product_categories.csv', encoding='utf-8-sig').groupby('product_id')['code'].agg(set)
    df['codes'] = df['product_id'].map(codes)
    texts = df['text_for_nlp'].tolist()

    # the vectors take time, so we save them and use them again if the text is the same
    path = OUT / 'embeddings.npz'
    if path.exists():
        saved = np.load(path)
        if saved['texts'].tolist() == texts:
            return df, saved['vectors']

    vectors = embed(texts)
    np.savez_compressed(path, texts=np.array(texts), vectors=vectors)
    return df, vectors


def idea_features(texts, vectors):
    """The input of the idea model: the text and its MiniLM vector."""
    features = pd.DataFrame(vectors).add_prefix('v')
    features['text'] = list(texts)
    return features


@lru_cache(1)
def idea_model():
    """The model from the notebook."""
    return joblib.load(OUT / 'idea_model.joblib')


def match_idea(text):
    """Returns the probability of each category, the 5 most similar products and the status:
    classified, needs_clarification (the model is not sure) or out_of_scope (not business software)."""
    vector = embed([text])
    probs = idea_model().predict_proba(idea_features([text], vector))[0]
    probs = pd.Series(probs, index=idea_model().classes_).sort_values(ascending=False)

    df, vectors = products()
    similarity = pd.Series(vectors @ vector[0], index=df.index).nlargest(5)
    similar = df.loc[similarity.index, ['name', 'origin', 'category']]
    similar['similarity'] = similarity

    if similarity.mean() < MIN_SIMILARITY:
        status = 'out_of_scope'
    elif probs.iloc[0] < MIN_PROBABILITY:
        status = 'needs_clarification'
    else:
        status = 'classified'
    return probs, similar, status
