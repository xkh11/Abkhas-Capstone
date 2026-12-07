"""Paraphrases and near-neighbors drawn up for this routing evaluation."""
import pytest

from official_faq import CHECKED, normalize
from test_engine import make


CASES = [
    ('متى أكون مستعدة أطلق مشروعي للسوق؟', 'MONSHAAT_LAUNCH_READINESS'),
    ('هل منتجي فعلا جاهز للإطلاق؟', 'MONSHAAT_LAUNCH_READINESS'),
    ('When is the right time to launch my startup?', 'MONSHAAT_LAUNCH_READINESS'),
    ('كيف أتأكد إن فيه طلب على فكرتي؟', 'MONSHAAT_MARKET_VALIDATION'),
    ('وش أسوي عشان أختبر الفكرة مع عملاء محتملين؟', 'MONSHAAT_MARKET_VALIDATION'),
    ('How can I validate demand for a new idea?', 'MONSHAAT_MARKET_VALIDATION'),
    ('كيف أبني نموذج أولي من فكرتي؟', 'MONSHAAT_PROTOTYPE'),
    ('وش أحتاج عشان أصمم MVP؟', 'MONSHAAT_PROTOTYPE'),
    ('How should I design a prototype for my product?', 'MONSHAAT_PROTOTYPE'),
    ('وش الطريقة عشان أسعر منتجي؟', 'MONSHAAT_PRICING'),
    ('كيف أحدد سعر اشتراك مناسب للخدمة؟', 'MONSHAAT_PRICING'),
    ('How can I price my new subscription service?', 'MONSHAAT_PRICING'),
    ('كيف أحجز الاسم التجاري للمنشأة؟', 'MOC_TRADE_NAME'),
    ('أبغى أحجز اسم تجاري قبل إصدار السجل، وش أسوي؟', 'MOC_TRADE_NAME'),
    ('How can I reserve a trade name before registration?', 'MOC_TRADE_NAME'),
    ('هل حجز الاسم التجاري يكفي بدل تسجيل العلامة التجارية؟', 'NAME_COMPARISON'),
    ('وش الفرق بين الاسم التجاري والعلامة التجارية؟', 'NAME_COMPARISON'),
    ('Is commercial name reservation the same as trademark registration?', 'NAME_COMPARISON'),
    ('كيف أسجل شعار متجري كعلامة؟', 'SAIP_TRADEMARK_NAME'),
    ('أبي أحمي اسم شركتي من التقليد، كيف؟', 'SAIP_TRADEMARK_NAME'),
    ('How can I protect my new brand name?', 'SAIP_TRADEMARK_NAME'),
    ('وش أسوي عشان أحمي الكود حق تطبيقي؟', 'SAIP_SOFTWARE_COPYRIGHT'),
    ('كيف أسجل تطبيقي كمصنف برمجي؟', 'SAIP_SOFTWARE_COPYRIGHT'),
    ('How can I protect my software source code?', 'SAIP_SOFTWARE_COPYRIGHT'),
    ('كيف أودع طلب براءة لاختراعي؟', 'SAIP_PATENT'),
    ('وش شروط الحصول على براءة للاختراع؟', 'SAIP_PATENT'),
    ('How do I file a patent application for my invention?', 'SAIP_PATENT'),
    ('كم رسوم تجديد العلامة التجارية؟', None),
    ('كيف أضبط سعر البيع في الفاتورة الإلكترونية؟', None),
    ('وش الفرق بين حجز موعد وحجز قاعة؟', None),
]


@pytest.mark.parametrize('query,expected', CASES)
def test_reviewed_topic_retrieves_expected_source(query, expected):
    assistant, retriever, generator = make([])
    assistant.protocol = 'text'
    assistant.faq.today = lambda: CHECKED
    assert normalize(query) not in assistant.faq.index
    if expected is None:
        assert assistant.faq.answer(query) is None
        return
    # The text protocol hands the reviewed card to the model first, so the answer fits the question.
    generator.outputs = iter([f'Tailored answer.\nSOURCES: {expected}', 'PASS'])
    trace = {}
    result = assistant.answer({'query': query}, trace=trace)
    assert result['status'] == 'answered'
    assert result['sources'][0]['id'] == expected
    assert trace['attempts'][0]['evidence_ids'][0] == expected
    assert len(generator.calls) == 2


@pytest.mark.parametrize('query', [
    'كيف أبني نسخة بسيطة من فكرتي عشان أجربها مع العملاء؟',
    'اقترح لي برامج سعودية لبناء نموذج أولي',
    'What Saudi tools can I use to build a prototype?',
])
def test_saudi_tools_for_a_prototype(query):
    assistant, retriever, generator = make([])
    assistant.faq.today = lambda: CHECKED
    result = assistant.answer({'query': query})
    assert result['answer_origin'] == 'reviewed_topic'
    assert [source['id'] for source in result['sources']] == [
        'MONSHAAT_PROTOTYPE', 'ETLAQ_APP_BUILDER', 'BSURE_SURVEYS', 'ZID_STORE',
    ]
    assert not retriever.calls and not generator.calls
