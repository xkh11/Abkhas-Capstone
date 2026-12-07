"""Conservative bilingual topic routing and numeric grounding; no answer templates."""
import re
from decimal import Decimal
from stage1 import norm

# Explicit topic conjunctions, not a learned classifier or universal semantic verifier.
def intent(question):
    q=norm(question)
    vat=re.search(r'\bvat\b|value.added tax|ضريبه القيمه المضافه',q)
    registration=re.search(r'regist|threshold|تسجيل|حد التسجيل|\b[انيت]?سجل\b',q)
    invoice=re.search(r'e.invoic|integration|فوتره|ربط|تكامل',q)
    if vat and registration and not invoice:
        mandatory=bool(re.search(r'mandatory|compulsory|required|\bmust\b|have to|need to|الزام|اجبار|يلزم|ملزم',q))
        voluntary=bool(re.search(r'voluntary|optional|اختيار|طوعي',q))
        threshold=bool(re.search(r'threshold|limit|how much|turnover|revenue|حد|كم|مبلغ',q))
        # 'any': the user named neither type, so one correctly typed threshold is enough.
        aspect=('both' if mandatory else 'any') if mandatory==voluntary else ('mandatory' if mandatory else 'voluntary')
        terms={'both':'التسجيل الإلزامي التسجيل الاختياري','any':'التسجيل الإلزامي التسجيل الاختياري','mandatory':'التسجيل الإلزامي','voluntary':'التسجيل الاختياري'}[aspect]
        return {'topic':'vat_registration','sources':{'N03','N04','N05','N06'},'query':f'ضريبة القيمة المضافة {terms} حد التسجيل التوريدات السنوية ريال سعودي اثني عشر شهرا','threshold':threshold,'aspect':aspect}
    if re.search(r'personal data|personal information|pdpl|البيانات الشخصيه',q) and re.search(r'transfer|disclos|نقل|افصاح',q) and re.search(r'outside|abroad|overseas|cross.border|international|خارج|دولي',q):
        return {'topic':'data_transfer','sources':{'D01','D02','D03','D04'},'query':'نقل البيانات الشخصية خارج المملكة الضمانات المناسبة الأحكام العامة تقويم المخاطر','threshold':False}
    return None

DIGITS=str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٬٫','01234567890123456789,.')
def numbers(text):
    text=text.translate(DIGITS)
    return {Decimal(x.replace(',','')) for x in re.findall(r'(?<!\d)\d+(?:,\d{3})*(?:\.\d+)?',text)}

def amounts(text):
    t=text.translate(DIGITS)
    found=set()
    for m in re.finditer(r'(?<!\d)\d+(?:,\d{3})*(?:\.\d+)?',t):
        around=t[max(0,m.start()-12):m.end()+14]
        if re.search(r'ريال|ر\.س|\bsar\b|riyal|%|٪|الف|ألف|thousand|million|مليون',around,re.I):found|=numbers(m.group())
    return found

def threshold_amounts(text,aspect):
    t=norm(text).translate(DIGITS)
    markers=list(re.finditer(r'الزامي|اختياري',t))
    found=set()
    for m in re.finditer(r'\d+(?:,\d{3})+(?:\.\d+)?|\d{4,}',t):
        if not re.search(r'ريال',t[max(0,m.start()-35):m.end()+35]):continue
        # Historical transitional amounts must not be treated as present thresholds.
        if re.search(r'قبل.{0,65}(?:2018|2019)|موعد اقصاه.{0,35}2018',t[max(0,m.start()-100):m.end()+120]):continue
        near=[z for z in markers if abs(z.start()-m.start())<=240]
        if not near:continue
        nearest=min(near,key=lambda z:abs(z.start()-m.start()))
        if nearest.group()==('الزامي' if aspect=='mandatory' else 'اختياري'):
            found.update(numbers(m.group()))
    return found

CHUNK_ID=re.compile(r'^[A-Z]\d\d_\d{4}$')
def filter_pool(question,pool):
    p=intent(question)
    if not p:return pool
    # Curated official cards are not corpus chunks; keep them.
    return [x for x in pool if not CHUNK_ID.match(x['id']) or x['id'].split('_')[0] in p['sources']]

def validate_answer(question,answer,evidence,said=None):
    p=intent(question)
    if not p:return None
    if not evidence or len(filter_pool(question,evidence))!=len(evidence):return 'off_topic_citations'
    text=' '.join(x['text'] for x in evidence)
    # Only money amounts are checked: article numbers and dates are not, and the user's own figures are allowed.
    # said: the user's own messages when the question was rewritten from a conversation.
    asked={n*m for n in numbers(question if said is None else said) for m in (1,1000,1000000)} # "500 ألف" is 500,000
    if amounts(answer)-numbers(text)-asked:return 'unsupported_numeric_value'
    if p['threshold']:
        if not re.search(r'\bsar\b|\briyals?\b|ريال',norm(answer)):return 'expected_currency'
        supplied=numbers(answer)
        ok={a:bool(supplied & set().union(*(threshold_amounts(x['text'],a) for x in evidence))) for a in ('mandatory','voluntary')}
        need={'both':all,'any':any}.get(p['aspect'])
        if not (need(ok.values()) if need else ok[p['aspect']]):return 'threshold_not_supported_for_requested_type'
        if p['aspect'] in ('mandatory','voluntary'):
            opposite='voluntary' if p['aspect']=='mandatory' else 'mandatory'
            wrong=set().union(*(threshold_amounts(x['text'],opposite) for x in evidence))
            if supplied & wrong:return 'mixed_threshold_types'
    return None
