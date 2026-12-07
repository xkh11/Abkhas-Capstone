"""Match normalized questions to documented topics, without tokenizing source titles."""
import re

REQUEST = re.compile(
    r'\b(?:كيف|وش|ايش|ما|هل|ابغى|ابغي|ابي|ودي|احتاج|اقترح|رشح|recommend|suggest|متي|how|what|can|does|is|should)\b'
)
SPECIFIC_DETAIL = re.compile(
    r'فاتور[هة]|فوتر[هة]|e.invoic|رسوم|تكلف[هة] التسجيل|كم (?:السعر|المدة|المده)|اعتراض|تجديد|مخالف[هة]|تعدي'
    r'|\b(?:fees?|appeal|renewal|infringement|deadline|how long)\b'
)
# Each rule requires distinct signals where a single word could describe another subject.
TOPICS = {
    'NAME_COMPARISON': (
        r'فرق|مقارنه|يكفي|نفس|same|difference|versus|\bvs\b|enough',
        r'اسم تجاري|الاسم التجاري|trade name|commercial name',
        r'علام[هة] (?:ال)?تجاري[هة]|trademark',
    ),
    'MOC_TRADE_NAME': (
        r'احجز|حجز|احجزه|reserve|reservation',
        r'(?:اسم|الاسم) (?:التجاري|تجاري|المنشا[هة])|trade name|commercial name',
    ),
    'SAIP_TRADEMARK_NAME': (
        r'علام[هة] (?:ال)?تجاري[هة]|trademark|(?:اسم|شعار) (?:مشروعي|المشروع|متجري|المتجر|شركتي|الشرك[هة])|(?:business|brand|project) name',
        r'اسجل|تسجيل|احمي|حماي[هة]|ملكي[هة] فكري[هة]|trademark|registr|protect',
    ),
    'SAIP_SOFTWARE_COPYRIGHT': (
        r'كود|سورس|الشفرة|شفر[هة]|برمجي|برامج|تطبيقي|التطبيق|software|source code|\bapp\b',
        r'احمي|حماي[هة]|ملكي[هة] فكري[هة]|مصنف|حقوق المؤلف|حق المؤلف|copyright|protect',
    ),
    'SAIP_PATENT': (
        r'براء[هة]|اختراعي|patent|invention',
        r'اقدم|اودع|اسجل|تسجيل|ايداع|شروط|احمي|حماي[هة]|apply|file|register|qualify|protect',
    ),
    'MONSHAAT_MARKET_VALIDATION': (
        r'اختبر|اتحقق|ات[ا]كد|اعرف|اقيس|validat|test|check|measure',
        r'فكرتي|فكر[هة]|طلب|احتياج|عملاء|idea|demand|customers',
        r'طلب|احتياج|عملاء|السوق|اختبر (?:الفكر[هة]|فكرتي)|demand|market|customers|validate',
    ),
    'MONSHAAT_PROTOTYPE': (
        r'نموذج (?:اول[يى]|مبدي[يئ])|النموذج الاولي|\bmvp\b|prototype'
        r'|نسخ[هة] (?:بسيط[هة]|تجريبي[هة]|اولي[هة])|(?:simple|basic|test) version',
        r'ابني|اسوي|ابدا|اصمم|اختار|احتاج|برامج|برنامج|ادوات|اقترح|رشح|'
        r'build|create|design|start|need|tools?|recommend|suggest',
    ),
    'MONSHAAT_PRICING': (
        r'اسعر|تسعير|احدد سعر|اختار سعر|سعر مناسب|\bprice\b|pricing',
        r'منتج|خدم[هة]|اشتراك|البيع|product|service|subscription',
    ),
    'MONSHAAT_LAUNCH_READINESS': (
        r'جاهز|مستعد|وقت مناسب|متي|ready|readiness|when|right time',
        r'اطلق|اطلاق|طرح|launch',
        r'فكر|مشروع|منتج|idea|product|business|startup',
    ),
}
TOPICS = {key: tuple(re.compile(term) for term in terms) for key, terms in TOPICS.items()}


def reviewed_topic(question):
    if not REQUEST.search(question) or SPECIFIC_DETAIL.search(question):
        return None
    matches = [key for key, signals in TOPICS.items() if all(signal.search(question) for signal in signals)]
    if 'NAME_COMPARISON' in matches and set(matches) <= {'NAME_COMPARISON', 'SAIP_TRADEMARK_NAME', 'MOC_TRADE_NAME'}:
        return 'NAME_COMPARISON'
    return matches[0] if len(matches) == 1 else None
