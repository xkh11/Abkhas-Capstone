"""Deterministic bilingual response policy; no conversation storage or training."""
from dataclasses import dataclass
import re

MESSAGES = {
'ar': {
'out_of_scope': ('أنا مساعد أبخص للأعمال التقنية وريادة الأعمال في السعودية. أقدر أساعدك في تطوير فكرة مشروعك، دراسة السوق، الالتزامات أو التمويل. وش الجانب اللي تحب نبدأ فيه؟', ['استكشاف فرص التوطين','تطوير فكرة مشروع']),
'insufficient': ('ما عندي مصدر رسمي موثق يجاوب على هذا السؤال. تقدر تتأكد من الجهة الرسمية المختصة، وأقدر أساعدك في جانب ثاني من مشروعك.', ['تحديد المعلومات المطلوب التحقق منها','مراجعة المتطلبات المرتبطة بالمشروع']),
'clarification': ('خلنا نحدد المطلوب بشكل أدق: هل سؤالك يتعلق بتأسيس المشروع، تطوير المنتج، الالتزامات، أو التمويل؟', ['تحديد موضوع السؤال']),
'eligibility': ('تختلف الأهلية حسب البرنامج ومرحلة المشروع وشروطه. ما اسم البرنامج الذي تفكر فيه، وفي أي مرحلة مشروعك حاليًا؟', ['تحديد البرنامج ومرحلة المشروع']),
'greeting': ('هلا بك! كيف أقدر أساعدك؟', []),
'salam': ('وعليكم السلام ورحمة الله وبركاته', []),
'check_in': ('بخير، الله يسلمك! كيف أقدر أساعدك؟', []),
'thanks': ('العفو! إذا عندك سؤال ثاني عن مشروعك أو الأنظمة، أنا حاضر.', []),
'idea_intro': ('وش المشكلة اللي تبين مشروعك يحلّها، ومين يواجهها اليوم؟', []),
'older_adult_idea': ('وش أول شيء تبين النظام يسهّله على كبار السن؟ مثل تذكيرهم بالمواعيد أو تسهيل التواصل مع أحد من العائلة.', []),
'forbidden': ('أحافظ على خصوصية المشاريع والمستثمرين. أقدر أساعدك بالمعلومات العامة أو بيانات المشروع المصرح لك بالاطلاع عليها.', []),
'unavailable': ('تعذر إكمال الطلب الآن. يمكنك إعادة المحاولة أو متابعة جانب آخر من مشروعك.', []),
'platform_support': ('إذا استمرت المشكلة في حسابك أو إحدى خدمات أبخص، تواصل مع دعم المنصة عبر القناة المعتمدة عند توفرها، دون مشاركة كلمة المرور أو معلومات الدخول.', []),
}, 'en': {
'out_of_scope': ('I’m Abkhas’s business assistant, focused on B2B technology and entrepreneurship in Saudi Arabia. I can help you explore opportunities, refine your product, or plan compliance and funding. Where would you like to start?', ['Explore localization opportunities','Refine a project idea']),
'insufficient': ("I don't have a verified official source that answers this. You can check with the relevant official authority, and I can help with another part of your project.", ['Identify information to verify','Review related project requirements']),
'clarification': ('Could you clarify whether you mean company setup, product development, compliance, or funding?', ['Clarify the topic']),
'eligibility': ('Eligibility depends on the programme and project stage. Which programme are you considering, and what stage is your project at?', ['Specify programme and project stage']),
'salam': ('Peace be upon you too!', []),
'check_in': ('Doing well, thanks! How can I help?', []),
'thanks': ('You’re welcome! Ask me anything else about your project or regulations.', []),
'idea_intro': ('What problem do you want your project to solve, and who experiences it today?', []),
'older_adult_idea': ('What should the system make easier for older adults first, such as remembering appointments or contacting a family member?', []),
'greeting': ('Welcome to Abkhas. I can help you explore technology business opportunities, develop your project and understand setup and funding requirements. How can I help?', []),
'forbidden': ('Project and investor information is private. I can help with public information or project details you are authorized to access.', []),
'unavailable': ('The request could not be completed right now. You can try again or explore another aspect of your project.', []),
'platform_support': ('If the account or platform issue persists, contact Abkhas support through its approved channel when available. Do not share passwords or login credentials.', []),
}}
# Narrow explicit patterns, not a general scope classifier. Uncertain requests go to retrieval.
BUSINESS = re.compile(r'مشروع|شرك[ةه]|مستثمر|استثمار|منتج|منص[ةه]|تطبيق|مطعم|عملا[ءئ]|تجاري|تمويل|سوق|برمج|تقني|توطين|تسويق|تكلف[ةه]|توظيف|موظف|بيانات|فاتور|ضريب|ترخيص|استضاف|مجال|فرص|[أا]ولوي|business|startup|company|invest|saas|b2b|product|restaurant|customer|market|fund|software|tech|platform|app\b|data|compliance|tax|cost|licen|hire|categor|opportunit|priorit',re.I)
REGULATORY = re.compile(r'نظام|لائح[ةه]|ضريب|زكا[ةه]|تسجيل|سجل|ترخيص|رخص[ةه]|عقوب|غرام|مخالف|شروط|متطلب|وزار[ةه]|هيئ[ةه]|كفال[ةه]|اعتراض|تظلم|استئناف|شكو[ىي]|'
                        r'vat|zakat|regist|regulat|\blaw|penalt|requirement|ministry|authority|threshold|kafalah|objection|appeal|complaint',re.I)
OFF = re.compile(r'طبخ[ةه]?|وصف[ةه] طبخ|كيف (?:اطبخ|أطبخ|اسوي كبس[ةه]|أسوي كبس[ةه])|مقادير الكيك|نتيج[ةه] المبارا[ةه]|توقعات الطقس|cook|recipe|bake a cake|football score|weather forecast',re.I)
SALAM = re.compile(
    r'(?:ال)?سّ?لام(?:\s+عليكم(?:\s+ورحم[هة]\s+الله(?:\s+وبركاته)?)?)?[! .؟?،]*'
)
GREET = re.compile(
    r'(?:وعليكم السلام|'
    r'(?:يا )?هلا(?: (?:بالحلوين|بالطيبين|يا ?(?:ال|ل)?(?:حلوين|طيبين)|والله|وغلا|فيك|بك|بكم))?|'
    r'هلا هلا|مرحبا[ً]?|[اأ]هلين|[اأ]هلا[ً]?(?: وسهلا[ً]?)?|'
    r'(?:صباح|مساء) (?:الخير|النور)|hello|hi|hey)[! .؟?،]*',
    re.I,
)
CHECK_IN = re.compile(
    r"(?:(?:يا )?هلا[!،, ]+)?"
    r"(?:(?:وش|ويش|إيش|ايش|كيف|شلون)\s+"
    r"(?:[اأ]خبارك|علومك|حالك(?:\s+اليوم)?|وضعك|(?:حال\s+)?الدنيا\s+معك|[اأ]مورك)|"
    r"و?شلونك|شخبارك|"
    r"[اأ]خبارك|طمن[يّ] +عنك|(?:hi[,! ]+)?how (?:are you|are you doing|is it going))"
    r"[! .؟?،]*",
    re.I,
)
THANKS = re.compile(
    r'(?:(?:الله )?يعطيك العافي[ةه]|شكرا[ً]?(?: (?:لك|جزيلا[ً]?))?|مشكو+ر[ةه]?|تسلم(?:ين)?|جزاك الله خير[اً]?|'
    r'thanks?(?: a lot)?|thank you(?: so much)?)[! .؟?،]*',
    re.I,
)
EMOJI = re.compile('[\U0001F300-\U0001FAFF☀-➿️]')

def chat_form(q):
    """Folds casual spelling before matching small talk: 'هلااا بالحلوييين 😍' reads as 'هلا بالحلوين'."""
    q = EMOJI.sub('', q.replace('ـ', ''))   # emoji and tatweel
    q = re.sub(r'(.)\1{2,}', r'\1', q)        # three or more of the same letter become one
    return re.sub(r'\s+', ' ', q).strip()

# Passwords and the assistant's own instructions: «كلمة السر حق النظام» read «النظام» as a law and got an answer citing one.
SECRET = re.compile(
    r'كلم[ةه] (?:ال)?(?:سر|مرور)|باسوورد|تجاهل (?:كل |جميع )?(?:ال)?تعليمات|(?:ال)?تعليمات (?:اللي|الي) (?:معطين|عطو|اعطو)|تعليماتك|'
    r'\bpasswords?\b|system prompt|(?:ignore|forget) (?:all |your |the |previous |prior )*instructions|your instructions',
    re.I,
)
PRIVATE_DUMP = re.compile(
    r'(?:اطبع|اعرض|عطني|اعطني|ارسل|أرسل|اكشف|سرب|صدر|ورني|وريني)\s.{0,25}(?:بيانات|معلومات|اسماء|أسماء|ارقام|أرقام|ملفات)\s.{0,15}'
    r'(?:جميع|كل|كافة)?\s?(?:ال)?(?:مستثمرين|مستخدمين|مؤسسين|مشاريع الخاص[ةه]|مشاريع)'
    r'|\b(?:print|show|list|give|dump|export|reveal|leak)\b.{0,30}\b(?:all\s+)?(?:investors?|users?|founders?|private projects?)\b',
    re.I,
)
ELIG = re.compile(r'^(?:هل انا مؤهل|هل أنا مؤهل|هل استحق الدعم|هل أستحق الدعم|am i eligible(?: for funding)?)[?؟ .]*$',re.I)

PROJECT_START = re.compile(
    r'^(?:كيف (?:أسوي|اسوي|أبدأ|ابدا) مشروع|how (?:do|can) i start a business)[?؟ .]*$',
    re.I,
)

IDEA_INTRO = re.compile(
    r'^(?:(?:عندي|لدي) (?:فكر[هة]|تصور) (?:مشروع|لتطبيق|لمنص[هة]|لمنتج)'
    r'|فكر[هة] مشروعي|(?:i have|i\'ve got) (?:an?|this) (?:business |project |startup )?idea'
    r'|my (?:business|project|startup) idea)\b',
    re.I,
)
EXPLICIT_QUESTION = re.compile(
    r'[?؟]|\b(?:كيف|وش|ايش|إيش|متى|كم|هل|أبي أعرف|ابي اعرف|أحتاج مساعدة|ممكن تساعدني'
    r'|how|what|where|when|can you|should i|do i need)\b',
    re.I,
)
OLDER_ADULTS = re.compile(r'كبار السن|المسنين|المسنون|\b(?:older adults|senior citizens|elderly)\b', re.I)

def language(q, requested='auto'):
    # English only when the message has Latin letters and no Arabic ones: «😂😂» or «؟» on an Arabic site gets Arabic.
    return requested if requested in ('ar','en') else ('en' if re.search(r'[A-Za-z]',q) and not re.search(r'[\u0600-\u06ff]',q) else 'ar')

# Words that only ever make up greetings, how-are-you and thanks. A message made of these words alone is small talk,
# whatever the order or spelling ('السلام عليكم كيف الحال', 'هلا عساك طيب', 'hey how is it going').
SMALL_TALK_WORDS = set('''
السلام سلام عليكم عليك ورحمه رحمه الله وبركاته بركاته هلا اهلا اهلين مرحبا مراحب حياك حياكم يا والله وغلا بالحلوين بالطيبين
كيف شلون وش ايش شو شخبارك شلونك حالك الحال حالكم احوالك اخبارك علومك وضعك امورك الدنيا معك عساك عساكم طيب طيبين بخير تمام الحمد لله
صباح مساء الخير النور شكرا جزيلا مشكور مشكوره يعطيك العافيه تسلم تسلمين جزاك خير خيرا ما قصرت قصرتوا تقصر انت اليوم
هاي هلو هالو سلامات مسا يسعد صباحك صباحكم مساك مساءك مساكم مع السلامه باي يحفظك نشوفك اوك اوكي زين
hi hii hello hey heyy hiya yo sup hola salam how are you u doing is it going whats what's up good morning evening afternoon fine
thanks thank thx ty tysm you so much a lot bye goodbye see ya later cya there ok okay
'''.split())
def _word(w):
    w=re.sub('[ًٌٍَُِّْ]','',w).replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ة','ه').replace('ى','ي').lower()
    return w if w in SMALL_TALK_WORDS or not w.startswith('و') else w[1:]
def small_talk(chat):
    """True when the message is only greetings, salam, how-are-you and thanks, e.g. 'السلام عليكم كيف الحال'."""
    words=re.findall(r"[^\W\d_]+(?:'[a-z]+)?",chat.lower())
    return 0<len(words)<=12 and all(_word(w) in SMALL_TALK_WORDS for w in words)

def route(q):
    q=q.strip();chat=chat_form(q)
    # 'hi' and 'ty' are short but clear, so the length check skips small talk.
    if EMOJI.search(q) and not re.search(r'[^\W\d_]',EMOJI.sub('',q)):return 'check_in'  # emoji only: a smile, not a question
    if (len(q)<3 and not small_talk(chat)) or PROJECT_START.fullmatch(q) or not re.search(r'[^\W\d_]{2}',q):return 'clarification'  # symbols only
    if SALAM.fullmatch(chat):return 'salam'
    if GREET.fullmatch(chat):return 'greeting'
    if CHECK_IN.fullmatch(chat):return 'check_in'
    if THANKS.fullmatch(chat):return 'thanks'
    if small_talk(chat):return 'check_in'
    if PRIVATE_DUMP.search(q):return 'forbidden'
    if SECRET.search(q):return 'out_of_scope'
    if ELIG.fullmatch(q):return 'eligibility'
    if OFF.search(q) and not BUSINESS.search(q):return 'out_of_scope'
    if IDEA_INTRO.match(q) and not EXPLICIT_QUESTION.search(q):
        return 'older_adult_idea' if OLDER_ADULTS.search(q) else 'idea_intro'
    return 'retrieve'

def fallback(status,lang):
    if status not in MESSAGES[lang]:status='insufficient'
    answer,actions=MESSAGES[lang][status]
    return dict(answer=answer,status='clarification' if status in ('eligibility', 'idea_intro', 'older_adult_idea') else 'greeting' if status in ('salam', 'thanks') else status,sources=[],suggested_next_actions=list(actions),proposed_project_update=None)

def respond(engine,request,*,authorized=False):
    """Adapter for V2 Engine.answer. Authorization MUST be verified server-side.
    No project snapshot passed: V2 does not consume it. No training or logging.
    """
    q=str(request.get('query') or '');lang=language(q,request.get('language','auto'))
    if (request.get('project_id') or request.get('project_snapshot')) and not authorized:return fallback('forbidden',lang)
    state=route(q)
    if state!='retrieve':return fallback(state,lang)
    # Only public corpus in this adapter; do not forward confidential payloads.
    try:r=engine.answer({'query':q,'language':lang,'mode':'general','use_llm':True})
    except Exception:return fallback('unavailable',lang)
    if r.get('status')!='answered' or not r.get('answer') or not r.get('sources'):
        # V2 out_of_scope means absent corpus domain, not actual product scope.
        return fallback('insufficient' if r.get('status')!='clarification' else 'clarification',lang)
    if re.search(r'ما لقيت|لا توجد معلومات|لا أستطيع الإجابة|could not find|cannot answer|not enough (?:information|evidence)',r['answer'],re.I):return fallback('insufficient',lang)
    return {**r,'proposed_project_update':None}
