"""Writes site_cards.json: the site's obligation steps and support programmes (site/js/data.js) as cards for Hur.

Run it again whenever data.js changes (from the repo root or from rag/):
    python rag/build_site_cards.py

Fees, times and dates are copied exactly as the site has them, with their "unofficial source" and "needs checking" labels.
"""
import json
from datetime import date
from pathlib import Path

RAG = Path(__file__).resolve().parent
DATA = RAG.parent / 'site' / 'js' / 'data.js'
OUT = RAG / 'site_cards.json'
EVIDENCE_TYPE = 'abkhas_site_requirement'
NOTE_AR = 'هذه بيانات صفحة المتطلبات في موقع أبخص، جمعها الفريق من مصادر عامة.'
NOTE_EN = 'This is the Abkhas requirements page data, gathered by the team from public sources.'
UNOFFICIAL_AR = '(مصدره غير رسمي، يحتاج تحقق من الجهة)'
UNOFFICIAL_EN = '(unofficial source; check with the authority)'


def load():
    text = DATA.read_text(encoding='utf-8')
    return json.loads(text[text.find('{'):text.rstrip().rstrip(';').rfind('}') + 1])


def value(v, lang):
    return v if v and v.strip() not in ('—', '-') else ('غير محدد' if lang == 'ar' else 'not stated')


def step_line(o, lang):
    x = o[lang]
    if lang == 'ar':
        line = (f"الخطوة {o['step']}: {x['name']}. الجهة: {x['authority']}. الرسوم: {value(x.get('fees'), lang)}. "
                f"المدة: {value(x.get('duration'), lang)}. متى: {value(x.get('when'), lang)}.")
        return line + (f' {UNOFFICIAL_AR}' if not o['official'] else '')
    line = (f"Step {o['step']}: {x['name']}. Authority: {x['authority']}. Fees: {value(x.get('fees'), lang)}. "
            f"Time: {value(x.get('duration'), lang)}. When: {value(x.get('when'), lang)}.")
    return line + (f' {UNOFFICIAL_EN}' if not o['official'] else '')


def programme_line(p, lang):
    x = p[lang]
    if lang == 'ar':
        line = f"{x['name']} ({x['authority']}): {x['offers']}. لمن: {x['eligibility']}. الموعد: {x['deadline']}."
        return line + (f' {UNOFFICIAL_AR}' if not p['official'] else '')
    line = f"{x['name']} ({x['authority']}): {x['offers']}. Who: {x['eligibility']}. Deadline: {x['deadline']}."
    return line + (f' {UNOFFICIAL_EN}' if not p['official'] else '')


def card(id, title, ar, en, q_ar, q_en, url, authority):
    return {'id': id, 'domain': 'abkhas_site', 'authority': authority, 'url': url or 'requirements.html', 'title': title,
            'ar': ar, 'en': en, 'queries_ar': q_ar, 'queries_en': q_en, 'checked_on': date.today().isoformat(),
            'evidence_type': EVIDENCE_TYPE}


def build():
    d = load()
    steps, programmes = d['obligations'], d['programs']
    cards = [
        card('SITE_OBLIGATIONS', 'خطوات تأسيس منتج تقني في السعودية (صفحة المتطلبات في أبخص)',
             NOTE_AR + ' الخطوات بالترتيب:\n' + '\n'.join('- ' + step_line(o, 'ar') for o in steps),
             NOTE_EN + ' The steps in order:\n' + '\n'.join('- ' + step_line(o, 'en') for o in steps),
             ['وش الالتزامات اللي علي عشان أطلق مشروعي', 'وش خطوات تأسيس شركة تقنية', 'كم تكلفة التراخيص والتسجيل', 'وش أسوي قبل الإطلاق'],
             ['what obligations do I have before launch', 'steps to set up a tech company in Saudi Arabia', 'how much do licences and registration cost'],
             'requirements.html', 'أبخص (تجميع من جهات متعددة)'),
        card('SITE_PROGRAMS', 'برامج الدعم في موقع أبخص',
             NOTE_AR + ' برامج الدعم:\n' + '\n'.join('- ' + programme_line(p, 'ar') for p in programmes),
             NOTE_EN + ' Support programmes:\n' + '\n'.join('- ' + programme_line(p, 'en') for p in programmes),
             ['وش برامج الدعم المناسبة لمشروعي', 'وش الدعم المتاح للشركات الناشئة', 'فيه تمويل أو احتضان'],
             ['which support programmes fit my startup', 'is there funding or incubation'],
             'roadmap.html', 'أبخص (تجميع من جهات متعددة)'),
    ]
    for o in steps:
        cards.append(card(f"SITE_STEP_{o['step']}", f"{o['ar']['name']} (صفحة المتطلبات في أبخص)",
                          NOTE_AR + '\n' + step_line(o, 'ar'), NOTE_EN + '\n' + step_line(o, 'en'),
                          [o['ar']['name'], f"كم رسوم {o['ar']['name']}", f"متى أحتاج {o['ar']['name']}"],
                          [o['en']['name'], f"{o['en']['name']} fees"], o.get('url'), o['ar']['authority']))
    for i, p in enumerate(programmes, 1):
        cards.append(card(f'SITE_PROGRAM_{i}', f"{p['ar']['name']} (برامج الدعم في أبخص)",
                          NOTE_AR + '\n' + programme_line(p, 'ar'), NOTE_EN + '\n' + programme_line(p, 'en'),
                          [p['ar']['name'], f"وش يقدم {p['ar']['name']}"], [p['en']['name']], p.get('url'), p['ar']['authority']))
    return cards


def strip_dates(cards):
    """The cards without their build date: what a fresh build is compared on."""
    return [{k: v for k, v in c.items() if k != 'checked_on'} for c in cards]


if __name__ == '__main__':
    cards = build()
    OUT.write_text(json.dumps(cards, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(cards)} cards written to {OUT.name}')
