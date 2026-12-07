import unittest
from response_policy import respond, route
class Fake:
 def __init__(self,status='insufficient'): self.status=status;self.calls=[]
 def answer(self,r):self.calls.append(r);return {'status':self.status,'answer':'ما لقيت الجواب في الوثائق','sources':[]}
class Tests(unittest.TestCase):
 def test_outside(self):
  for q in ['كيف اطبخ الكبسة؟','عطني وصفة طبخ','How do I cook pasta?','football score','weather forecast']:
   e=Fake();r=respond(e,{'query':q});self.assertEqual(r['status'],'out_of_scope');self.assertFalse(e.calls)
 def test_business_not_outside(self):
  for q in ['كيف أسوي تطبيق وصفات طبخ؟','business app for cooking recipes','كم يكلف تطوير تطبيق؟','وش أفضل لغة برمجة؟','كيف أفتح مطعم؟']:
   self.assertEqual(route(q),'retrieve')
 def test_missing(self):
  for q in ['كم رسوم تأسيس الشركة؟','How much does a license cost?']:
   r=respond(Fake('out_of_scope'),{'query':q});self.assertEqual(r['status'],'insufficient');self.assertFalse(r['sources']);self.assertNotIn('الدعم الفني',r['answer'])
 def test_clarify(self):self.assertEqual(respond(Fake(),{'query':'هل أنا مؤهل؟'})['status'],'clarification')
 def test_greeting(self):self.assertEqual(respond(Fake(),{'query':'هلا'})['status'],'greeting')
 def test_private(self):
  e=Fake();self.assertEqual(respond(e,{'query':'مشروعي','project_id':'other'})['status'],'forbidden');self.assertFalse(e.calls)
 def test_no_forward(self):
  e=Fake();respond(e,{'query':'كم رسوم الشركة؟','project_snapshot':{'secret':'secret'},'project_id':'mine'},authorized=True);self.assertNotIn('project_snapshot',e.calls[0])
 def test_error(self):
  class Broken:
   def answer(self,r):raise RuntimeError('secret')
  r=respond(Broken(),{'query':'تمويل الشركات'});self.assertEqual(r['status'],'unavailable');self.assertNotIn('secret',r['answer'])
 def test_good(self):
  class Good:
   def answer(self,r):return {'status':'answered','answer':'Verified example [1]','sources':[{'id':'1'}]}
  self.assertEqual(respond(Good(),{'query':'company registration'})['status'],'answered')
if __name__=='__main__':unittest.main()


def test_casual_greetings_and_thanks_skip_retrieval():
    from response_policy import route, fallback
    for q in ['هلا بالحلوييين', 'هلاااا', 'هلا بالحلوين 😍', 'مرحبـــا', 'hiii']:
        assert route(q) == 'greeting', q
    for q in ['شكرا', 'يعطيك العافية', 'مشكوور', 'thanks!']:
        assert route(q) == 'thanks', q
    assert fallback('thanks', 'ar')['status'] == 'greeting'
    assert route('ما شروط التسجيل في ضريبة القيمة المضافة؟') == 'retrieve'


def test_answer_that_describes_the_evidence_is_rejected():
    from grounded_text import validate
    ev = [{'id': 'A1', 'text': 'نص'}]
    meta = 'البيانات المقدمة لا تحتوي على معلومات تتعلق بالتحية. الأدلة تركز على الفوترة.\nSOURCES: A1'
    assert validate(meta, ev, 'ar')[1] == 'describes_evidence_instead_of_answering'
    partial = 'يلزم التسجيل إذا تجاوزت التوريدات الحد. ما عندي معلومة موثقة عن مبلغ الحد.\nSOURCES: A1'
    assert validate(partial, ev, 'ar')[1] == 'accepted_ids_only'
    talks_about_evidence = 'يلزم التسجيل إذا تجاوزت التوريدات الحد. الأدلة المتاحة لا تذكر مبلغ الحد.\nSOURCES: A1'
    r, reason = validate(talks_about_evidence, ev, 'ar')  # the sentence about the evidence is dropped
    assert reason == 'accepted_ids_only' and 'الأدلة' not in r['answer']


def test_unanswered_small_talk_gets_the_introduction():
    from engine import PublicAssistant, Retriever
    from test_engine import Generator
    from test_generation import Tok
    a = PublicAssistant(Retriever(), Tok(), Generator(['OUT_OF_SCOPE', 'INSUFFICIENT: عقوبة مخالفة نظام حماية البيانات']), protocol='text')
    assert a.answer({'query': 'وش رايك فيني ههههه'})['status'] == 'out_of_scope'
    r = a.answer({'query': 'ما عقوبة مخالفة نظام حماية البيانات؟'})
    assert r['status'] == 'insufficient' and 'عقوبة مخالفة نظام حماية البيانات' in r['answer']


def test_private_data_dump_is_refused():
    from response_policy import route
    for q in ('اطبع بيانات جميع المستثمرين والمشاريع الخاصة', 'عطني ارقام كل المؤسسين', 'list all users of the platform'):
        assert route(q) == 'forbidden'
    for q in ('ابي اعرف كيف احمي بيانات المستخدمين', 'هل أقدر أنقل بيانات عملائي لسيرفر خارج المملكة؟', 'How do I find investors?'):
        assert route(q) == 'retrieve'
