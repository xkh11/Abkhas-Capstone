"""Adds ZATCA's official FAQ answers (new_sources/zatca_faq_2026-12-08.json) to official_faq.json as cards.

Run it again after editing the source file (from the repo root or from rag/):
    python rag/build_zatca_cards.py

Each card keeps the question and the answer word for word; old ZATCA_FAQ_* cards are replaced, nothing else is touched.
"""
import json
from pathlib import Path

RAG = Path(__file__).resolve().parent
SRC = RAG / 'new_sources' / 'zatca_faq_2026-12-08.json'
OUT = RAG / 'official_faq.json'
PREFIX = 'ZATCA_FAQ_'
TAB_AR = {'Value Added Tax': 'ضريبة القيمة المضافة', 'Corporate Income Tax': 'ضريبة دخل الشركات', 'Zakat': 'الزكاة'}


def card(e, src):
    return {
        'id': e['id'], 'domain': 'compliance', 'authority': 'هيئة الزكاة والضريبة والجمارك',
        'url': src['source_ar'], 'title': f"هيئة الزكاة والضريبة والجمارك — الأسئلة الشائعة: {e['q_ar']}",
        'evidence_type': 'official_page_excerpt', 'checked_on': src['viewed_on'],
        'ar': f"من صفحة الأسئلة الشائعة في موقع هيئة الزكاة والضريبة والجمارك (قسم {TAB_AR[e['tab']]})، اطّلع عليها في 8 ديسمبر 2026. السؤال: {e['q_ar']} الجواب: {e['a_ar']}",
        'en': f"From ZATCA's official FAQ page ({e['tab']}), viewed 8 December 2026. Question: {e['q_en']} Answer: {e['a_en']}",
        'queries_ar': [], 'queries_en': [],
    }


def main():
    src = json.loads(SRC.read_text(encoding='utf-8'))
    rows = [r for r in json.loads(OUT.read_text(encoding='utf-8')) if not r['id'].startswith(PREFIX)]
    rows += [card(e, src) for e in src['entries']]
    assert len({r['id'] for r in rows}) == len(rows)
    OUT.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(src['entries']), 'ZATCA cards;', len(rows), 'cards in', OUT.name)


if __name__ == '__main__':
    main()
