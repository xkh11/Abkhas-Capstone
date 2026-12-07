"""API for the app. Run it with: uvicorn api:app --port 8000, then open http://127.0.0.1:8000 (the interface) or /docs"""
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import recommender as rec



@asynccontextmanager
async def lifespan(app):
    rec.match_idea('نظام فواتير للمطاعم')  # loads the language model at start, so the first visitor does not wait
    yield


app = FastAPI(title='Abkhas AI', lifespan=lifespan)


class Founder(BaseModel):
    skills: list[str] = []
    hours_per_week: int = Field(20, ge=1, le=80)
    capital_sar: int = Field(100000, ge=0)
    experience: list[str] = []  # category codes
    interests: list[str] = []
    idea: str = Field('', max_length=500)  # optional, adds the roles the idea needs (AI, integration ...)


class Idea(BaseModel):
    text: str = Field(min_length=3, max_length=500)


def records(df):
    # JSON has no NaN, so missing values become null
    return df.astype(object).where(df.notna(), None).to_dict('records')


def check_code(code):
    if code not in rec.NAME:
        raise HTTPException(404, f'unknown category: {code}')


@app.get('/skills')
def skills():
    return rec.SKILLS


@app.get('/categories')
def categories():
    return records(rec.priority_table())


@app.get('/categories/{code}')
def category(code: str):
    check_code(code)
    details = rec.category_details(code)
    return {
        'complaints': records(details['complaints']),
        'launch_month': details['launch_month'],
        'rules': records(details['rules'])
    }


@app.post('/recommend')
def recommend(founder: Founder):
    for code in founder.experience + founder.interests:
        check_code(code)
    unknown = set(founder.skills) - set(rec.SKILLS)
    if unknown:
        raise HTTPException(422, f'unknown skills: {sorted(unknown)}')

    person = founder.model_dump()
    result = []
    for row in records(rec.recommend(person)):
        # why the founder fits: points of each part, the missing roles and what they cost
        fit = rec.founder_fit(row['code'], person, founder.idea)
        result.append({
            **{k: row[k] for k in ['code', 'category', 'priority', 'priority_min', 'priority_max', 'level', 'evidence',
                                   'fit', 'total', 'saudi_products', 'mine']},
            'fit_parts': fit['parts'],
            'missing_roles': [{'role': r['role'], 'salary': float(r['salary'])} for r in fit['missing'] if r['when'] == rec.START],
            'monthly_cost': fit['monthly_cost'],
            'months_covered': round(min(fit['months'], 99), 1)
        })
    return result


@app.post('/idea')
def idea(idea: Idea):
    probs, similar, status = rec.match_idea(idea.text)
    return {
        'status': status,
        'categories': [{'code': code, 'probability': round(p, 3)} for code, p in probs.head(3).items()],
        'similar': records(similar)
    }


# the interface in ../web, mounted last so the API routes above win. Skipped when only member03 is copied
WEB = Path(__file__).resolve().parent.parent / 'web'
if WEB.exists():
    app.mount('/', StaticFiles(directory=WEB, html=True), name='web')
