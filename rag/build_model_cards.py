"""Writes model_cards.json: the team's model results as evidence cards for the assistant.

Run it again whenever a member updates their outputs (from the repo root or from rag/):
    python rag/build_model_cards.py

The cards say plainly that the numbers are the Abkhas team's own estimates from public data, not official figures.
"""
import json
import sys
from datetime import date
from pathlib import Path

import pandas as pd

RAG = Path(__file__).resolve().parent
M03 = RAG.parent / 'members' / 'member03'
OUT = RAG / 'model_cards.json'
EVIDENCE_TYPE = 'abkhas_model_result'
AUTHORITY = 'فريق أبخص (نماذج تحليلية، وليست جهة رسمية)'

DIMS = ('gap', 'pain', 'demand', 'regulatory')
DIM_AR = {'gap': 'فجوة السوق المحلية', 'pain': 'ألم العميل', 'demand': 'نمو الطلب', 'regulatory': 'الدفع التنظيمي'}
DIM_EN = {'gap': 'local market gap', 'pain': 'customer pain', 'demand': 'demand growth', 'regulatory': 'regulatory push'}
LEVEL_AR = {'high': 'أولوية مرتفعة', 'medium': 'أولوية متوسطة', 'low': 'أولوية منخفضة'}
EVIDENCE_AR = {'supported': 'كافية', 'exploratory': 'استكشافية (أحد الأبعاد بياناته قليلة)', 'insufficient': 'قليلة (بُعدين أو أكثر بياناتهم قليلة أو غير متوفرة)'}
EVIDENCE_EN = {'supported': 'sufficient', 'exploratory': 'exploratory (one dimension has little data)', 'insufficient': 'weak (two or more dimensions have little or no data)'}
MONTH_AR = [None, 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
MONTH_EN = [None, 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
# How people name each category: the engine adds the model cards only when a question names one, or asks about opportunities or the site.
# "الفوترة" is left out on purpose: questions about e-invoicing rules are about ZATCA, not about this category's score.
ALIASES = {
    'HR': ['الموارد البشرية', 'موارد بشرية', 'الرواتب', 'payroll', 'hr'],
    'PM': ['إدارة المشاريع', 'ادارة مشاريع', 'إدارة المهام', 'project management'],
    'ACC': ['المحاسبة', 'محاسبة', 'برنامج محاسبي', 'accounting', 'bookkeeping'],
    'ERP': ['تخطيط موارد المؤسسات', 'erp'],
    'CRM': ['علاقات العملاء', 'crm'],
    'DOC': ['إدارة الوثائق', 'الأرشفة', 'أرشفة', 'document management'],
    'COLLAB': ['التواصل الداخلي', 'التعاون الداخلي', 'team communication', 'collaboration'],
    'BI': ['ذكاء الأعمال', 'تحليل البيانات', 'business intelligence', 'bi'],
    'SUPPORT': ['خدمة العملاء', 'الدعم الفني', 'customer support', 'helpdesk'],
    'SEC': ['الأمن السيبراني', 'أمن سيبراني', 'cybersecurity'],
    'LMS': ['التدريب الإلكتروني', 'تدريب الموظفين', 'employee training', 'lms', 'e-learning'],
    'PROC': ['المشتريات', 'إدارة الإنفاق', 'procurement'],
    'POS': ['نقاط البيع', 'نقطة بيع', 'كاشير', 'point of sale', 'pos'],
    'INV': ['المخزون', 'مخزون', 'inventory'],
    'MKT': ['التسويق الآلي', 'أتمتة التسويق', 'marketing automation'],
    'ESIGN': ['التوقيع الإلكتروني', 'توقيع إلكتروني', 'e-signature', 'esign'],
}
RULE_AR = {'C': 'التزام', 'L': 'تفضيل محلي', 'S': 'دعم حكومي'}
RULE_EN = {'C': 'compliance', 'L': 'local preference', 'S': 'government support'}
EVIDENCE = M03.parent / 'member04' / 'data' / 'evidence.csv'
RULES_EN = dict(pd.read_csv(EVIDENCE, encoding='utf-8-sig')[['statement_ar', 'statement_en']].dropna().values) if EVIDENCE.exists() else {}
NOTE_AR = 'هذه نتائج نماذج فريق أبخص: تقدير تحليلي من بيانات عامة، وليست أرقامًا رسمية.'
NOTE_EN = 'These are the Abkhas team\'s model results: analytical estimates from public data, not official figures.'


def load():
    sys.path.insert(0, str(M03))
    import recommender as rec
    table = rec.priority_table()
    products = pd.read_csv(M03 / 'outputs/clean/product_categories.csv', encoding='utf-8-sig')
    english = pd.read_csv(M03 / 'english_names.csv', encoding='utf-8-sig').set_index('arabic')['english']
    return rec, table, products, english


def score(value):
    return None if pd.isna(value) else int(value)


def category_card(row, rank, details, products, en_name):
    code, ar_name = row['code'], row['category']
    rows = products[products['code'] == code]
    total, saudi = rows['product_id'].nunique(), int(row['saudi_products'])
    rel = {d: score(row[f'{d}_rel']) for d in DIMS}
    low = [d for d in DIMS if row[f'{d}_low'] and rel[d] is not None]
    missing = [d for d in DIMS if rel[d] is None]

    dims_ar = '، '.join(f'{DIM_AR[d]} {rel[d]}' if rel[d] is not None else f'{DIM_AR[d]} غير متوفر' for d in DIMS)
    dims_en = ', '.join(f'{DIM_EN[d]} {rel[d]}' if rel[d] is not None else f'{DIM_EN[d]} not available' for d in DIMS)
    ar = [f'{NOTE_AR} مجال {ar_name} ({code}):',
          f'- مؤشر أولوية التوطين {row["priority"]} من 100 ({LEVEL_AR[row["level"]]})، وترتيبه {rank} من 16 مجالًا.',
          f'- الأبعاد الأربعة من 100 (مقارنة بين المجالات الـ16، والرقم الأعلى يعني أكثر، فالرقم الصغير يعني قليل مقارنة بباقي المجالات): {dims_ar}.',
          f'- كفاية البيانات: {EVIDENCE_AR[row["evidence"]]}.']
    en = [f'{NOTE_EN} {en_name} ({code}):',
          f'- Localization priority index {row["priority"]} out of 100 ({row["level"]} priority), ranked {rank} of 16 categories.',
          f'- The four dimensions out of 100 (compared across the 16 categories; higher means more, so a small number means little compared with the other categories): {dims_en}.',
          f'- Data sufficiency: {EVIDENCE_EN[row["evidence"]]}.']
    if low:
        ar.append('- أبعاد بياناتها قليلة: ' + '، '.join(DIM_AR[d] for d in low) + '.')
        en.append('- Dimensions with little data: ' + ', '.join(DIM_EN[d] for d in low) + '.')
    if missing:
        ar.append('- البُعد غير المتوفر انتقل وزنه للأبعاد الباقية.')
        en.append('- A missing dimension\'s weight moves to the others.')
    ar.append(f'- المنتجات المرصودة في المجال {total}، منها {saudi} سعودية و{total - saudi} غير سعودية.')
    en.append(f'- Products found in the category: {total}, of which {saudi} are Saudi and {total - saudi} are not.')

    complaints = details['complaints'].head(3)
    if len(complaints):
        ar.append('- أكثر ما يشتكي منه العملاء في المراجعات العربية للمنتجات الحالية (تصنيف تقديري): '
                  + '، '.join(f'{c.aspect} ({int(c.n)} مراجعة)' for c in complaints.itertuples()) + '.')
        en.append('- What customers complain about most in Arabic reviews of current products (estimated labels): '
                  + ', '.join(f'{c.aspect} ({int(c.n)} reviews)' for c in complaints.itertuples()) + '.')
    rules = details['rules'].head(4)
    if len(rules):
        ar.append('- أنظمة رفعت درجة الدفع التنظيمي (جمعها العضو 4 من مصادر رسمية): '
                  + ' / '.join(f'{RULE_AR[r.dimension]}: {r.statement_ar} ({r.authority_ar})' for r in rules.itertuples()) + '.')
        en.append('- Rules behind the regulatory push score (collected by member 4 from official sources): '
                  + ' / '.join(f'{RULE_EN[r.dimension]}: {RULES_EN.get(r.statement_ar, r.statement_ar)}' for r in rules.itertuples()) + '.')
    months = details['launch_month']
    if months:
        ar.append(f'- أفضل شهر لإطلاق منتج في المجال حسب نموذج الطلب: {MONTH_AR[months[0]]}'
                  + (f'، وبعده {MONTH_AR[months[1]]}.' if len(months) > 1 else '.'))
        en.append(f'- Best month to launch in this category by the demand model: {MONTH_EN[months[0]]}'
                  + (f', then {MONTH_EN[months[1]]}.' if len(months) > 1 else '.'))
    else:
        ar.append('- ما فيه أفضل شهر للإطلاق لهذا المجال، لأن بيانات البحث السعودية فيه غير كافية.')
        en.append('- No best launch month for this category: its Saudi search data is not enough.')
    ar.append('- التفاصيل في صفحة فرص السوق وصفحة تحليل فرصة التوطين في موقع أبخص.')
    en.append('- Details are on the market opportunities and opportunity analysis pages of the Abkhas site.')

    q_ar = [ar_name, f'مجال {ar_name}', f'فرصة {ar_name}', f'وش وضع مجال {ar_name}', f'كم أولوية {ar_name}',
            f'هل {ar_name} فرصة كويسة', f'أفضل شهر لإطلاق {ar_name}', f'شكاوى عملاء {ar_name}', f'منافسين {ar_name}', f'أولوية التوطين في {ar_name}']
    q_en = [en_name, f'{en_name} opportunity', f'{en_name} priority', f'is {en_name} a good opportunity',
            f'best month to launch {en_name}', f'{en_name} customer complaints', f'{en_name} localization priority']
    return {**card(f'MODEL_{code}', f'نتائج تحليل أبخص: {ar_name} ({code})', '\n'.join(ar), '\n'.join(en), q_ar, q_en, 'market.html'),
            'aliases': [ar_name, en_name.lower(), code.lower(), *ALIASES[code]]}


def ranking_card(table, english):
    line_ar, line_en = [], []
    for rank, row in enumerate(table.itertuples(), 1):
        flag_ar = [] if row.evidence == 'supported' else ['بيانات ' + ('استكشافية' if row.evidence == 'exploratory' else 'قليلة')]
        flag_en = [] if row.evidence == 'supported' else [f'{row.evidence} data']
        if row.missing:
            flag_ar.append('ينقصه بُعد')
            flag_en.append('a dimension missing')
        flag_ar = f' ({"، ".join(flag_ar)})' if flag_ar else ''
        flag_en = f' ({", ".join(flag_en)})' if flag_en else ''
        line_ar.append(f'{rank}. {row.category} ({row.code}) {row.priority}{flag_ar}')
        line_en.append(f'{rank}. {english[row.category]} ({row.code}) {row.priority}{flag_en}')
    best = table[table['evidence'] == 'supported'].head(3)
    ar = (f'{NOTE_AR} ترتيب المجالات الـ16 حسب مؤشر أولوية التوطين (من 100):\n' + '\n'.join(line_ar)
          + '\nالمجالات اللي ينقصها بُعد تجي بعد المجالات اللي أبعادها الأربعة كاملة، حتى لو رقمها أعلى، لأن رقمها تقدير.'
          + '\nأعلى المجالات اللي بياناتها كافية: ' + '، '.join(f'{r.category} ({r.code}) {r.priority}' for r in best.itertuples()) + '.'
          + '\nالمجال المناسب لكل مؤسس يعتمد بعد على مهاراته ووقته ورأس ماله، وهذا اللي تحسبه صفحة ملف المؤسس.')
    en = (f'{NOTE_EN} The 16 categories ranked by the localization priority index (out of 100):\n' + '\n'.join(line_en)
          + '\nCategories with a missing dimension come after those with all four, even with a higher number, because their number is an estimate.'
          + '\nTop categories with sufficient data: ' + ', '.join(f'{english[r.category]} ({r.code}) {r.priority}' for r in best.itertuples()) + '.'
          + '\nThe right category for a founder also depends on their skills, time and capital, which the founder profile page computes.')
    q_ar = ['وش أفضل مجال', 'وش أفضل مجال أبدأ فيه', 'أفضل مجال للتوطين', 'أعلى مجال أولوية', 'ترتيب المجالات', 'وش المجالات اللي فيها فرصة',
            'وين الفرص في السوق السعودي', 'اقترح لي مجال', 'وش أكثر مجال يحتاج بديل سعودي', 'وش أضعف مجال', 'أولويات التوطين', 'فرص التوطين في البرمجيات',
            'وش أعلى مجال في أولوية التوطين', 'أعلى أولوية توطين', 'أفضل 3 مجالات', 'قارن بين المجالات']
    q_en = ['what is the best category', 'which category should I start in', 'best localization opportunity', 'rank the categories',
            'which software categories need a Saudi alternative', 'localization priorities',
            'which category has the highest localization priority', 'highest priority category', 'top categories', 'compare the categories']
    return card('MODEL_RANKING', 'نتائج تحليل أبخص: ترتيب المجالات', ar, en, q_ar, q_en, 'results.html')


def method_card(rec):
    w = {k: round(v * 100) for k, v in rec.WEIGHTS.items()}
    ar = (f'{NOTE_AR} كيف يُحسب مؤشر أولوية التوطين في أبخص:\n'
          f'- المؤشر = {w["gap"]}% فجوة السوق المحلية + {w["pain"]}% ألم العميل + {w["demand"]}% نمو الطلب + {w["regulatory"]}% الدفع التنظيمي.\n'
          '- كل بُعد يتحول لمقياس من 0 إلى 1 بين المجالات الـ16، وإذا نقص بُعد ينتقل وزنه للأبعاد الباقية.\n'
          '- المستوى: ثلث المجالات أولوية مرتفعة، وثلثها متوسطة، وثلثها منخفضة.\n'
          '- فجوة السوق المحلية (العضو 1): كل ما قلت حصة المنتجات السعودية في المجال، زادت الفجوة. يطابق المنتجات الأجنبية بالسعودية من وصفها.\n'
          '- ألم العميل (العضو 1): شكاوى العملاء اللي يحلها منتج محلي، مثل اللغة العربية والأنظمة السعودية والدعم والتكامل، من المراجعات العربية.\n'
          '- نمو الطلب (العضو 2): النمو المتوقع لاهتمام البحث في السعودية خلال 12 شهرًا من Google Trends.\n'
          '- الدفع التنظيمي (العضو 4): الأنظمة اللي تدفع الشركات لحل محلي أو متوافق، من مصادر رسمية.\n'
          '- التوصية (العضو 3): تصنف فكرة المؤسس وتجمع الدرجات في المؤشر.\n'
          '- حدود النتائج: وسوم المراجعات انعملت بمساعدة الذكاء الاصطناعي ولم يكتمل وسمها المستقل من الفريق، وبعض المجالات ما لها درجة طلب لأن بيانات البحث السعودية فيها ضعيفة، والمراجعات العربية مو بالضرورة من مستخدمين سعوديين.')
    en = (f'{NOTE_EN} How the Abkhas localization priority index is computed:\n'
          f'- Index = {w["gap"]}% local market gap + {w["pain"]}% customer pain + {w["demand"]}% demand growth + {w["regulatory"]}% regulatory push.\n'
          '- Each dimension is scaled from 0 to 1 across the 16 categories; a missing dimension\'s weight moves to the others.\n'
          '- Level: a third of the categories are high priority, a third medium and a third low.\n'
          '- Local market gap (member 1): the smaller the share of Saudi products, the larger the gap; foreign products are matched to Saudi ones by description.\n'
          '- Customer pain (member 1): complaints a local product would solve (Arabic language, Saudi rules, support, integration) from Arabic reviews.\n'
          '- Demand growth (member 2): forecast growth of Saudi search interest over 12 months from Google Trends.\n'
          '- Regulatory push (member 4): rules that push companies to a local or compliant solution, from official sources.\n'
          '- Recommendation (member 3): classifies the founder\'s idea and combines the scores into the index.\n'
          '- Limits: review labels were made with AI help and the team\'s independent labelling is not complete; some categories have no demand score because Saudi search data is weak; Arabic reviews are not necessarily from Saudi users.')
    q_ar = ['كيف يحسب مؤشر الأولوية', 'وش معنى مؤشر أولوية التوطين', 'كيف تحسبون الدرجة', 'وش يعني فجوة السوق', 'وش يعني ألم العميل',
            'وش يعني نمو الطلب', 'وش يعني الدفع التنظيمي', 'من وين جبتوا الأرقام', 'هل الأرقام دقيقة', 'وش النماذج اللي تستخدمونها']
    q_en = ['how is the priority index computed', 'what does the localization priority mean', 'where do the numbers come from',
            'what is customer pain', 'what is the market gap score', 'how accurate are the scores']
    return card('MODEL_METHOD', 'نتائج تحليل أبخص: طريقة حساب المؤشر', ar, en, q_ar, q_en, 'results.html')


def site_card():
    ar = ('صفحات موقع أبخص ووش تسوي (معلومة عن الموقع نفسه):\n'
          '- فرص السوق: مقارنة المجالات الـ16 بمؤشر الأولوية النهائي من نماذج الفريق.\n'
          '- ملف المؤسس: معلومات المؤسس (المهارات والوقت ورأس المال)، ويستخدمها الموقع عشان يخصص التوصيات وبرامج الدعم.\n'
          '- تسجيل الفكرة: يوصف المؤسس فكرته، والموقع يقترح المجال الأقرب ويحلل الفرصة.\n'
          '- تحليل فرصة التوطين: مؤشر أولوية التوطين وأبعاده الأربعة، مع المصادر.\n'
          '- تحليل المنافسين وتحسين الفكرة: مقارنة المنتجات الأجنبية والسعودية في المجال، وشكاوى العملاء، وتوصيات التحسين.\n'
          '- المتطلبات الحكومية والإجراءات: الإجراءات اللازمة لتأسيس المنشأة وإطلاق المنتج، مع الجهة والمصدر.\n'
          '- التمويل وجهات الدعم: برامج الدعم والجهات المناسبة للمشروع.\n'
          '- خارطة إطلاق المنتج: مراحل ومهام مبنية على المتطلبات والدعم ونتائج التحليل.\n'
          '- نتائج نماذج الفريق: كل نماذج المشروع ونتايجها، وكيف تجتمع في مؤشر أولوية التوطين.\n'
          '- مشاريعي وصفحتي: أفكار المستخدم ومشاريعه وتقدّمه.\n'
          '- المساعد الذكي: يجاوب عن الفرص والأنظمة والدعم من مصادر المشروع ويذكرها.')
    en = ('The Abkhas site pages and what they do (a fact about the site itself):\n'
          '- Market opportunities: the 16 categories compared by the team\'s final priority index.\n'
          '- Founder profile: the founder\'s skills, time and capital, used to tailor recommendations and support programmes.\n'
          '- Submit an idea: the founder describes the idea; the site suggests the closest category and analyses the opportunity.\n'
          '- Opportunity analysis: the localization priority index and its four dimensions, with sources.\n'
          '- Competitors and idea improvement: foreign and Saudi products in the category, customer complaints and improvement tips.\n'
          '- Government requirements: the steps to set up the company and launch the product, with the authority and source.\n'
          '- Funding and support: support programmes and bodies that suit the project.\n'
          '- Launch roadmap: phases and tasks built on the requirements, support and analysis results.\n'
          '- Team model results: every project model, its results, and how they combine into the priority index.\n'
          '- My projects and dashboard: the user\'s ideas, projects and progress.\n'
          '- Smart assistant: answers about opportunities, regulations and support from the project\'s sources and cites them.')
    q_ar = ['وش أقدر أسوي في الموقع', 'كيف أستخدم الموقع', 'وين ألقى المتطلبات', 'وين أسجل فكرتي', 'وين ألقى المنافسين', 'وين برامج الدعم',
            'وش صفحات الموقع', 'كيف أحلل فكرتي', 'وين خارطة الإطلاق', 'كيف أعرف أي مجال يناسبني']
    q_en = ['how do I use the site', 'where can I find the requirements', 'where do I submit my idea', 'what pages does the site have',
            'where are the support programmes', 'how do I analyse my idea']
    return card('SITE_GUIDE', 'دليل صفحات موقع أبخص', ar, en, q_ar, q_en, 'index.html', authority='أبخص')


def card(id, title, ar, en, q_ar, q_en, url, authority=AUTHORITY):
    return {'id': id, 'domain': 'abkhas_model', 'authority': authority, 'url': url, 'title': title, 'ar': ar, 'en': en,
            'queries_ar': q_ar, 'queries_en': q_en, 'checked_on': date.today().isoformat(), 'evidence_type': EVIDENCE_TYPE}


def build():
    rec, table, products, english = load()
    cards = [ranking_card(table, english), method_card(rec), site_card()]
    for rank, row in enumerate(table.to_dict('records'), 1):
        cards.append(category_card(row, rank, rec.category_details(row['code']), products, english[row['category']]))
    return cards


def strip_dates(cards):
    """The cards without their build date: what a fresh build is compared on."""
    return [{k: v for k, v in c.items() if k != 'checked_on'} for c in cards]


if __name__ == '__main__':
    cards = build()
    OUT.write_text(json.dumps(cards, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(cards)} cards written to {OUT.name}')
