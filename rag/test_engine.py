import json
from engine import PublicAssistant
from test_generation import Tok
class Retrieval:
    def __init__(self): self.calls=[]
    def search(self,q,k):
        self.calls.append(q);return [{'id':str(i),'text':'public evidence'} for i in range(10)]
class Generator:
    def __init__(self,outputs):self.outputs=iter(outputs);self.calls=[]
    def __call__(self,m):self.calls.append(m);return next(self.outputs)
def make(outputs):
    r=Retrieval();g=Generator(outputs);return PublicAssistant(r,Tok(),g),r,g
def answer(i):return json.dumps({'status':'answered','answer':'Example only','evidence_ids':[str(i)]})
MISS='{"status":"insufficient","answer":"","evidence_ids":[]}'
def test_answer():
    e,r,g=make([answer(0)]);assert e.answer({'query':'company registration'})['status']=='answered';assert len(g.calls)==1

def test_expand():
    e,r,g=make([MISS,answer(5)]);assert e.answer({'query':'company registration'})['sources'][0]['id']=='5';assert len(g.calls)==2

def test_outside():
    e,r,g=make([]);assert e.answer({'query':'How do I cook pasta?'})['status']=='out_of_scope';assert not r.calls

def test_clarify():
    e,r,g=make([]);assert e.answer({'query':'هل أنا مؤهل؟'})['status']=='clarification';assert not r.calls

def test_private():
    e,r,g=make([])
    for key in ['project_id','project_snapshot','investor_id','user_context']:
        assert e.answer({'query':'company registration',key:'private','authorized':True})['status']=='forbidden'
    assert e.answer({'query':'company registration','history':'not a list'})['status']=='clarification'
    assert not r.calls and not g.calls

def test_fallback():
    e,r,g=make([MISS,MISS]);assert e.answer({'query':'company registration'})['status']=='insufficient'

def test_bad_citation():
    e,r,g=make([answer(99),answer(99)]);assert e.answer({'query':'company registration'})['status']=='insufficient'

def test_error():
    e,r,g=make([]);assert e.answer({'query':'company registration'})['status']=='unavailable'

def test_long():
    e,r,g=make([]);assert e.answer({'query':'x'*4001})['status']=='clarification';assert not r.calls


def test_colloquial_greeting_skips_retrieval_and_citations():
    from abkhas_browser import page

    assistant, retriever, generator = make([])
    for question in ('اهلا', 'اهلين', 'هلا بك', 'مرحبا', 'هلا بالحلوين', 'هلا يالطيبين', 'يا هلا والله!'):
        result = assistant.answer({'query': question})
        assert result['status'] == 'greeting'
        assert result['answer'] == 'هلا بك! كيف أقدر أساعدك؟'
        assert result['sources'] == []
        assert 'المصادر' not in page(question, result)
    assert not retriever.calls and not generator.calls

    from response_policy import route
    assert route('هلا بالحلوين، كيف أحجز اسم تجاري؟') == 'retrieve'


def test_project_description_asks_about_user_need_without_retrieval():
    from response_policy import route

    assistant, retriever, generator = make([])
    for question, expected in (
        ('عندي فكره مشروع اني ابني نظام صحي يساعد كبار السن', 'كبار السن'),
        ('عندي فكرة مشروع لتوصيل المنتجات من المتاجر', 'المشكلة'),
        ("I've got a project idea for older adults", 'older adults'),
    ):
        result = assistant.answer({'query': question})
        assert result['status'] == 'clarification'
        assert result['sources'] == []
        assert expected in result['answer']
    assert not retriever.calls and not generator.calls
    assert route('عندي فكرة مشروع يساعد كبار السن، كيف أختبر الطلب؟') == 'retrieve'


def test_social_check_in_skips_retrieval_and_sources():
    from abkhas_browser import page

    assistant, retriever, generator = make([])
    for question in (
        'وش علومك؟', 'وش اخبارك؟', 'وشلونك؟', 'كيف حالك؟', 'وش حال الدنيا معك؟.',
        'كيف حال الدنيا معك', 'كيف الدنيا معك؟', 'شلون الدنيا معك؟', 'كيف أمورك؟',
        'وش أخبارك؟', 'هلا، شلونك؟', 'How are you?',
    ):
        result = assistant.answer({'query': question})
        assert result['status'] == 'check_in'
        assert result['sources'] == []
        assert 'المصادر' not in page(question, result)
    assert assistant.answer({'query': 'وش اخبارك؟'})['answer'] == 'بخير، الله يسلمك! كيف أقدر أساعدك؟'
    assert not retriever.calls and not generator.calls

    from response_policy import route
    assert route('وش أخبارك؟ كيف أحجز اسم تجاري؟') == 'retrieve'
    assert route('كيف حال الدنيا معك، وكم حد التسجيل في ضريبة القيمة المضافة؟') == 'retrieve'

def test_salam_returns_salam_without_sources():
    assistant, retriever, generator = make([])
    for question in (
        'سلام', 'سلام عليكم', 'السلام', 'السلام عليكم', 'السلام عليكم ورحمه الله',
        'السلام عليكم ورحمه الله وبركاته .', 'السلام عليكم ورحمة الله وبركاته',
    ):
        result = assistant.answer({'query': question})
        assert result['status'] == 'greeting'
        assert result['answer'] == 'وعليكم السلام ورحمة الله وبركاته'
        assert not result['sources']
    assert not retriever.calls and not generator.calls
