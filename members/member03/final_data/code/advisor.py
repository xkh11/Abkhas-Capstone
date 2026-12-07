"""Project team + founder match. Plain rules, no training and no LLM needed.

required_team(category, idea, skills)  -> roles the project needs, when, why, and whether the founder already covers them
founder_fit(category, idea, founder)   -> 0-100 fit, the same formula as recommender.py
best_categories(founder, scores)       -> top 3 categories for someone with no idea

roles.csv is the team's own setting (edit it freely).
"""
import csv, re
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROLES = list(csv.DictReader(open(HERE / "roles.csv", encoding="utf-8-sig")))
START, ALL = "من البداية", "كل الفئات"


def required_team(category, idea="", skills=()):
    out = []
    for r in ROLES:
        in_cat = r["category"] == ALL or category in r["category"].split(" | ")
        by_idea = bool(r["idea_keywords"]) and re.search(r["idea_keywords"], idea, re.I)
        if by_idea or (in_cat and not (r["category"] == ALL and r["idea_keywords"])):
            out.append({"role": r["role"], "when": r["when"], "why": r["why"], "covered": r["skill"] in skills, "salary": r["monthly_salary_sar"]})
    return out


def founder_fit(category, idea, founder):
    """The same fit as recommender.py, so the team has one formula. founder needs skills, hours_per_week, capital_sar."""
    import sys
    sys.path.insert(0, str(HERE.parents[1]))  # recommender.py is two folders up
    import recommender as rec  # here and not at the top, because recommender imports this file
    code = {name: c for c, name in rec.NAME.items()}[category]
    fit = rec.founder_fit(code, {"experience": [], **founder}, idea)
    return {"score": fit["score"], "parts": fit["parts"], "missing_roles": [r["role"] for r in fit["missing"]]}


def best_categories(founder, scores, n=3):
    """scores = {category: localization score 0-100} from the team's index. Half opportunity, half founder fit."""
    r = [(c, round((s + founder_fit(c, "", founder)["score"]) / 2)) for c, s in scores.items()]
    return sorted(r, key=lambda x: -x[1])[:n]


if __name__ == "__main__":  # self-check
    f = {"skills": ["تطوير ويب"], "hours_per_week": 20, "capital_sar": 100000}
    acc = [r["role"] for r in required_team("المحاسبة والفوترة", "نظام محاسبة للمطاعم بالذكاء الاصطناعي")]
    assert "مطور تكامل" in acc and "مهندس ذكاء اصطناعي" in acc
    assert "مهندس ذكاء اصطناعي" not in [r["role"] for r in required_team("المحاسبة والفوترة", "برنامج فواتير")]
    a, b = founder_fit("المحاسبة والفوترة", "", f), founder_fit("المحاسبة والفوترة", "", {**f, "skills": []})
    assert a["score"] > b["score"] and 0 <= b["score"] <= 100
    assert len(best_categories(f, {"المحاسبة والفوترة": 80, "إدارة المشاريع": 60})) == 2
    print("ok")
