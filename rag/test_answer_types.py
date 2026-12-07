"""Response types of the text protocol, the meaning check and the money-amount check."""
import pytest
from engine import PublicAssistant
from test_engine import Retrieval, Generator
from test_generation import Tok
from grounded_text import classify, validate
from relevance_guard import validate_answer, amounts

def ask(outputs, q='company registration'):
    g = Generator(outputs); trace = {}
    r = PublicAssistant(Retrieval(), Tok(), g, protocol='text').answer({'query': q}, trace=trace)
    return r, g, trace

def test_general_guidance_has_note_and_no_sources():
    r, g, _ = ask(['GENERAL: ERP runs operations; CRM manages customer relationships.'])
    assert r['status'] == 'answered' and r['sources'] == [] and r['answer_origin'] == 'llm_general_guidance'
    assert 'إرشاد عام' in r['answer'] or 'general guidance' in r['answer'] and len(g.calls) == 1

def test_general_guidance_with_an_amount_is_rejected():
    assert classify('GENERAL: Registration costs 1,200 SAR.', 'en')[0] == 'invalid'
    r, g, _ = ask(['GENERAL: It costs 1,200 SAR.'] * 3)
    assert r['status'] == 'insufficient' and len(g.calls) == 4  # three tries, then the no-source note

def test_clarify_and_out_of_scope():
    r, _, _ = ask(['CLARIFY: What activity will the company do?'])
    assert r['status'] == 'clarification' and r['answer'] == 'What activity will the company do?'
    assert ask(['OUT_OF_SCOPE'])[0]['status'] == 'out_of_scope'

def test_insufficient_names_the_topic_without_numbers():
    r, _, _ = ask(['INSUFFICIENT: trademark fees 2025 https://x.example'])
    assert r['status'] == 'insufficient' and 'trademark fees' in r['answer']
    assert '2025' not in r['answer'] and 'http' not in r['answer']

def test_verifier_rejection_retries_then_stops():
    r, g, trace = ask(['Answer.\nSOURCES: 1', 'FAIL: says per day'] * 3)
    assert r['status'] == 'insufficient' and len(g.calls) == 7
    assert trace['attempts'][0]['reason'].startswith('verifier') and 'says per day' in g.calls[2][-1]['content']

@pytest.mark.parametrize('opening', ['بناءً على الأدلة المقدمة، لا توجد معلومات.', 'المعلومات المتاحة لا تغطي هذا.', 'Based on the provided evidence, yes.'])
def test_answers_that_describe_the_evidence_are_rejected(opening):
    assert validate(opening + '\nSOURCES: A1', [{'id': 'A1', 'text': 'x'}], 'ar')[0]['status'] == 'insufficient'

def test_users_own_amount_is_allowed_but_invented_amounts_are_not():
    q = 'مبيعاتي 500 ألف ريال، هل يلزمني التسجيل الإلزامي في ضريبة القيمة المضافة؟'
    ev = [{'id': 'N05_0013', 'text': 'التسجيل الإلزامي إذا تجاوزت التوريدات 375,000 ريال خلال اثني عشر شهرا'}]
    assert validate_answer(q, 'نعم، 500 ألف تتجاوز 375,000 ريال.', ev) is None
    assert validate_answer(q, 'نعم، والحد 400,000 ريال.', ev) == 'unsupported_numeric_value'
    assert amounts('المادة 29 من اللائحة') == set()


def test_in_the_evidence_phrase_is_dropped_not_rejected():
    ev = [{'id': 'A1', 'text': 'نص'}]
    r, reason = validate('لا توجد معلومات موثقة في الأدلة حول التأسيس من المنزل، فالأدلة تركز على التوظيف. سجّل برنامجك كمصنف.\nSOURCES: A1', ev, 'ar')
    assert reason == 'accepted_ids_only' and 'الأدلة' not in r['answer'] and 'كمصنف' in r['answer']

def test_answer_that_only_lists_gaps_is_rejected():
    ev = [{'id': 'A1', 'text': 'نص'}]
    assert validate('لا توجد معلومات موثقة عن أفضل برنامج.\n\nما عندي معلومة موثقة عن الحاضنات.\nSOURCES: A1', ev, 'ar')[1] == 'only_says_what_is_missing'

def test_invented_id_next_to_real_ones_is_dropped():
    ev = [{'id': 'A1', 'text': 'نص'}]
    r, reason = validate('Answer.\nSOURCES: A1, Z9', ev, 'en')
    assert reason == 'accepted_ids_only' and [s['id'] for s in r['sources']] == ['A1']
    assert validate('Answer.\nSOURCES: Z9', ev, 'en')[1] == 'unknown_evidence_id'

def test_general_guidance_with_saudi_specifics_is_rejected():
    assert classify('GENERAL: سجل في هيئة الزكاة قبل البيع.', 'ar')[1] == 'general_with_saudi_specifics'
    assert classify('GENERAL: CRM rules start in 2026.', 'en')[1] == 'general_with_saudi_specifics'

def test_unnamed_threshold_type_needs_one_correct_threshold():
    q = 'أتوقع مبيعاتي 500 ألف ريال، هل يلزمني التسجيل في ضريبة القيمة المضافة؟'
    ev = [{'id': 'ZATCA_VAT_MANDATORY', 'text': 'الحد الإلزامي للتسجيل في ضريبة القيمة المضافة 375,000 ريال.'}]
    assert validate_answer(q, 'نعم، الحد الإلزامي 375,000 ريال ومبيعاتك 500 ألف ريال.', ev) is None
    assert validate_answer('What is the VAT registration threshold?', 'It is SAR 375,000.', ev) is None


def test_greetings_get_a_model_reply_without_retrieval():
    from response_policy import route
    assert route('السلام عليكم كيف حالك') == 'check_in' and route('هلا، شكرا') == 'check_in'
    assert route('السلام عليكم كم رسوم السجل التجاري؟') == 'retrieve'
    r, g, trace = ask(['وعليكم السلام ورحمة الله، الحمد لله بخير، وأنت كيف حالك؟'], q='السلام عليكم كيف حالك')
    assert r['status'] == 'greeting' and r['answer'].startswith('وعليكم السلام') and len(g.calls) == 1
    assert g.calls[0][0]['content'].startswith('You are Abkhas') and trace['route'] == 'small_talk'

def test_small_talk_inside_a_question_reply_is_a_chat_answer():
    assert classify('CHAT: هلا والله! وش أقدر أساعدك فيه؟', 'ar') == ('chat', 'هلا والله! وش أقدر أساعدك فيه؟')
    r, _, _ = ask(['CHAT: هلا والله! وش أقدر أساعدك فيه؟'], 'ابغى اسولف معك شوي')
    assert r['answer_origin'] == 'llm_small_talk' and 'إرشاد عام' not in r['answer']

@pytest.mark.parametrize('q', ['السلام عليكم كيف الحال', 'هلا عساك طيب', 'السلام عليكم ورحمة الله وبركاته، شلونك؟',
                               'صباح الخير، كيف الحال معك اليوم؟', 'hey how is it going'])
def test_greeting_phrasings_are_small_talk(q):
    from response_policy import route
    assert route(q) in ('salam', 'greeting', 'check_in', 'thanks')

@pytest.mark.parametrize('q', ['السلام عليكم كم رسوم السجل التجاري؟', 'كيف الحال في ضريبة القيمة المضافة', 'صباح الخير ابي اسجل شركة', 'How are taxes calculated?'])
def test_greeting_before_a_question_still_retrieves(q):
    from response_policy import route
    assert route(q) == 'retrieve'

@pytest.mark.parametrize('q', ['hi', 'yo', 'ty', 'hello there', 'bye', 'ok', 'هاي', 'يسعد صباحك', 'مع السلامة', 'اوكي'])
def test_short_greetings_are_small_talk_not_unclear(q):
    from response_policy import route
    assert route(q) in ('salam', 'greeting', 'check_in', 'thanks')

@pytest.mark.parametrize('q', ['', 'ab', '@@@', 'هل'])
def test_short_unclear_messages_still_ask_for_detail(q):
    from response_policy import route
    assert route(q) == 'clarification'


HISTORY = [{'role': 'user', 'content': 'How do I register a company?'}, {'role': 'assistant', 'content': 'It costs SAR 9,999 and takes 3 days.'}]

def test_amounts_from_earlier_answers_are_not_the_users_own():
    q = 'ما حد التسجيل الاختياري في ضريبة القيمة المضافة؟'
    ev = [{'id': 'V', 'text': 'يجوز التسجيل الاختياري إذا تجاوزت التوريدات 187,500 ريال'}]
    assert validate_answer(q, 'الحد الاختياري 187,500 ريال، والإلزامي 375,000 ريال.', ev, said='طيب والاختياري؟') == 'unsupported_numeric_value'
    assert validate_answer(q, 'الحد الاختياري 187,500 ريال، ومبيعاتك 500 ألف ريال تتجاوزه.', ev, said='مبيعاتي 500 ألف ريال. طيب والاختياري؟') is None

def test_browser_history_is_read_safely():
    from abkhas_browser import read_history
    assert read_history('not json') == [] and read_history('{"a": 1}') == [] and read_history('[1,2,3,4,5]') == [2, 3, 4, 5]

def test_a_salam_nobody_said_is_dropped():
    from grounded_text import drop_unasked_salam
    assert drop_unasked_salam('كم الحد؟', {'status': 'answered', 'answer': 'وعليكم السلام،\n\nالحد 375,000 ريال.'})['answer'] == 'الحد 375,000 ريال.'
    assert drop_unasked_salam('السلام عليكم كم الحد؟', {'status': 'answered', 'answer': 'وعليكم السلام، الحد 375,000 ريال.'})['answer'].startswith('وعليكم')

def test_the_model_writes_the_no_source_message_but_never_with_figures():
    r, _, _ = ask(['INSUFFICIENT: ما عندي مصدر رسمي موثّق عن غرامات التأخر في التسجيل، تأكد منها عند الجهة المختصة.'])
    assert r['answer_origin'] == 'llm_insufficient' and r['answer'].startswith('ما عندي مصدر')
    r, _, _ = ask(['INSUFFICIENT: الغرامة 10,000 ريال تقريبًا حسب المصدر.'])
    assert '10,000' not in r['answer'] and r.get('answer_origin') != 'llm_insufficient'

def test_after_every_try_fails_the_no_source_message_is_about_the_question():
    r, g, _ = ask(['FAIL'] * 3 + ['ما عندي مصدر رسمي يجاوب عن تسجيل الشركات، وأقدر أساعدك في جانب ثاني من مشروعك.'])
    assert r['status'] == 'insufficient' and r['answer_origin'] == 'llm_insufficient' and 'company registration' == g.calls[-1][-1]['content']
    r, _, _ = ask(['FAIL'] * 3 + ['اتصل على 920000000'])
    assert r.get('answer_origin') != 'llm_insufficient'

def test_no_source_notes_drop_organisations_the_user_did_not_name():
    from grounded_text import _drop_unasked_names as drop
    assert drop("I don't have a verified source on SDB funding. Please check the Saudi Development Bank website. I can help with other parts of your project.",
                'How much funding can I get from SDB?') == "I don't have a verified source on SDB funding. I can help with other parts of your project."
    assert 'GAZT' not in drop('No verified source on the income tax rate. Check the General Authority of Zakat and Tax (GAZT).', 'What is the income tax rate?')
    kept = 'ما عندي معلومة موثقة عن منحة XYZ-GRANT-TEST، راجع الجهة المانحة.'
    assert drop(kept, 'كيف أقدم على منحة XYZ-GRANT-TEST؟') == kept

def test_a_name_with_commas_is_dropped_whole():
    from grounded_text import _drop_unasked_names as drop
    assert drop('No verified source on the income tax rate. Please check the Zakat, Tax and Customs Authority, and I can help with other parts of your project.',
                'What is the income tax rate?') == 'No verified source on the income tax rate.'
    assert drop('ما عندي مصدر عن غرامة التأخر. تأكد منها عند هيئة الزكاة والضريبة والجمارك، أو أساعدك في جانب ثاني من مشروعك.', 'كم غرامة التأخر؟') == 'ما عندي مصدر عن غرامة التأخر. أساعدك في جانب ثاني من مشروعك.'

def test_a_reply_that_only_says_what_is_missing_and_asks_is_a_clarification_without_sources():
    r, _, _ = ask(['ما عندي معلومة موثقة عن هذا المصطلح، لأن السؤال غير واضح في المعلومات المتاحة. هل تقصد طرفًا في عقد عمل؟\nSOURCES: 1'])
    assert r['status'] == 'clarification' and r['sources'] == [] and r['answer'] == 'هل تقصد طرفًا في عقد عمل؟'

def test_talk_about_available_information_is_dropped_anywhere():
    from grounded_text import _tidy
    assert _tidy('الحد 375,000 ريال. ولا يوجد تفصيل أكثر في المعلومات المتاحة.') == 'الحد 375,000 ريال.'

def test_the_word_localisation_is_never_touched():
    r, _, _ = ask(['توطين البرامج فرصة.'], q='هلا')
    assert r['answer'] == 'توطين البرامج فرصة.'

def test_egyptian_mish_becomes_saudi_mo():
    r, _, _ = ask(['أنا مش خبير نكت، بس أقدر أساعدك.'], q='هلا')
    assert r['answer'] == 'أنا مو خبير نكت، بس أقدر أساعدك.'

def test_sources_show_when_they_were_last_checked():
    from abkhas_browser import page
    html = page('q', {'answer': 'a', 'sources': [{'title': 'T', 'url': 'https://x.gov.sa', 'verified_at': '2026-12-05'}]})
    assert 'آخر تحقق من المصدر: 2026-12-05' in html


def routed(checker_outputs, generator_outputs, q, history=None):
    gen, checker, trace = Generator(generator_outputs), Generator(checker_outputs), {}
    r = PublicAssistant(Retrieval(), Tok(), gen, protocol='text', checker=checker).answer({'query': q, 'history': history or []}, trace=trace)
    return r, gen, checker, trace

def test_fact_check_uses_the_checker():
    r, gen, checker, _ = routed(['TYPE: QUESTION\nQUESTION: company registration', 'PASS'], ['Answer.\nSOURCES: 1'], 'company registration')
    assert r['status'] == 'answered' and len(gen.calls) == 1 and len(checker.calls) == 2

def test_follow_up_is_rewritten_and_the_earlier_answer_is_never_evidence():
    import json
    r, gen, checker, trace = routed(['TYPE: QUESTION\nQUESTION: company registration', 'PASS'], ['Answer.\nSOURCES: 1'], 'and the documents?', HISTORY)
    assert trace['standalone_query'] == 'company registration' and r['status'] == 'answered'
    assert 'and the documents?' in checker.calls[0][1]['content'] and 'SAR 9,999' not in json.dumps(gen.calls)

def test_malformed_history_is_dropped_and_a_failed_routing_call_keeps_the_question():
    from grounded_text import recent, understand
    assert recent([{'role': 'system', 'content': 'x'}, 'bad', {'role': 'user', 'content': ' hi '}] + HISTORY * 3) == HISTORY * 2
    def broken(m): raise RuntimeError
    assert understand(broken, 'and the documents?', HISTORY) == ('question', 'and the documents?')
    assert understand(lambda m: '', 'and the documents?', HISTORY) == ('question', 'and the documents?')

@pytest.mark.parametrize('q', ['مين هي طرفه؟', 'انت غبي', 'who is Ahmed?'])
def test_banter_and_people_go_to_small_talk_without_search(q):
    r, gen, _, trace = routed(['TYPE: CHAT\nQUESTION: ' + q], ['ما أعرفها، بس أقدر أساعدك في مشروعك.'], q)
    assert r['status'] == 'greeting' and trace['route'] == 'small_talk' and len(gen.calls) == 1

def test_unclear_and_off_topic_messages():
    r, gen, _, _ = routed(['TYPE: UNCLEAR\nQUESTION: طيب والاختياري؟'], [], 'طيب والاختياري؟')
    assert r['status'] == 'clarification' and 'اكتب سؤالك كامل' in r['answer'] and not gen.calls
    assert routed(['TYPE: OUT_OF_SCOPE\nQUESTION: who won the league?'], [], 'who won the league?')[0]['status'] == 'out_of_scope'

def test_business_words_overrule_a_small_talk_call():
    r, gen, _, _ = routed(['TYPE: CHAT\nQUESTION: انت تقدر تساعدني في تسجيل الضريبة؟', 'PASS'], ['Answer.\nSOURCES: 1'], 'انت تقدر تساعدني في تسجيل الضريبة؟')
    assert r['status'] == 'answered'


def test_naming_abkhas_sends_the_about_abkhas_card():
    import json
    r, g, _ = ask(['لا، أبخص مساعد إرشادي.\nSOURCES: ABKHAS_ABOUT', 'PASS'], q='هل التسجيل في أبخص يغني عن السجل التجاري؟')
    assert 'ABKHAS_ABOUT' in json.dumps(g.calls[0], ensure_ascii=False) and r['sources'][0]['id'] == 'ABKHAS_ABOUT'

def test_a_procedure_question_the_router_calls_chat_is_still_answered():
    q = 'How long does take to process an objection?'
    r, gen, checker, trace = routed([f'TYPE: CHAT\nQUESTION: {q}', 'PASS'], ['Answer.\nSOURCES: 1'], q)
    assert trace['message_type'] == 'question' and r['status'] == 'answered'

def test_an_unlabelled_no_source_note_is_treated_as_insufficient():
    from grounded_text import classify
    assert classify('ما عندي معلومة موثقة عن مدة الاعتراض.\nSOURCES: 1', 'ar') == ('insufficient', 'ما عندي معلومة موثقة عن مدة الاعتراض.')
    assert classify("I don't have a verified official source on this.", 'en')[0] == 'insufficient'

def test_a_business_question_never_gets_small_talk_from_the_answer_model():
    r, _, _ = ask(['CHAT: Which objection do you mean?'], 'How long does a tax objection take?')
    assert r['status'] == 'clarification' and r['answer'] == 'Which objection do you mean?'
    r, _, _ = ask(['CHAT: I do not know the time for that.'], 'How long does a tax objection take?')
    assert r['status'] == 'insufficient' and r['sources'] == []

def test_a_rejected_no_source_note_is_never_pasted_in_as_the_topic():
    from grounded_text import insufficient_result
    r = insufficient_result("I don't have verified information on 2 kinds of objection.", 'en', 'objection time?')
    assert r['answer'].count("I don") <= 1 and '2 kinds' not in r['answer']
