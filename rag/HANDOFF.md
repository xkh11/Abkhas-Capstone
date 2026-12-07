# تسليم راق أبخص للتيم

هذا الملف فيه ثلاث أشياء:
1. كيف تشغّل الراق على الماك.
2. كيف الباك اند يربط الراق.
3. كيف صقر يكلم الباك اند.

**المفتاح:** يوصلك برسالة خاصة. لا تحطه في أي ملف، ولا في كود الموقع، ولا ترفعه على GitHub.

---

## 1. التشغيل على الماك

تحتاج Python 3.12 أو أحدث. لو ما عندك، نزّله من python.org.

افتح Terminal، والصق الأوامر وحدة وحدة.

1. تدخل المجلد (بعد ما تفك الـ zip في Downloads):
```bash
cd ~/Downloads/Abkhas_RAG_API
```

2. تجهّز البيئة وتثبّت المكتبات (أول مرة بس):
```bash
python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
```

3. تحط المفتاح. بدّل `المفتاح` باللي وصلك:
```bash
export OPENROUTER_API_KEY="المفتاح"
```

4. تشغّل المساعد:
```bash
python run_assistant.py --api-base https://openrouter.ai/api/v1 --api-model qwen/qwen3.6-27b --browser
```

تفتح لك صفحة «أبخص» في المتصفح.

**المرات الجاية:** الأمر 1، بعده `source .venv/bin/activate`، بعده الأمر 3، بعده الأمر 4.

**تتأكد إن كل شي سليم (اختياري):**
```bash
python -m pytest -q
```
لازم يطلع `265 passed`.

---

## 2. للباك اند: ربط الراق

الراق مكتبة بايثون، والباك اند يستوردها داخل نفس السيرفر. ما يحتاج سيرفر ثاني.

### الكود
انسخه في ملف عندكم، مثلًا `rag_service.py`، وعدّل مسار المجلد في السطر الثالث.

```python
import os, sys
from threading import Lock
sys.path.insert(0, '/path/to/Abkhas_RAG_API')  # مسار مجلد الراق

from engine import Retriever, PublicAssistant
from api_llm import ApproxTokenizer, make_generator, CHECKER
from dense import Embedder

BASE, MODEL = 'https://openrouter.ai/api/v1', 'qwen/qwen3.6-27b'
key = os.environ['OPENROUTER_API_KEY']
retriever = Retriever()
assistant = PublicAssistant(retriever, ApproxTokenizer(), make_generator(BASE, MODEL, key),
                            protocol='text', checker=make_generator(BASE, MODEL, key, **CHECKER))
embedder = Embedder(BASE, key)
retriever.enable_dense(embedder)
assistant.curated_search.enable_dense(embedder)
lock = Lock()  # سؤال واحد في نفس الوقت

def ask(query, history=None):
    with lock:
        r = assistant.answer({'query': query, 'history': (history or [])[-4:]})
    return {'status': r['status'], 'answer': r['answer'],
            'sources': [{k: s.get(k) for k in ('id', 'title', 'url', 'page')} for s in r['sources']]}
```

انجرب هالكود من مجلد ثاني: سؤال عن حد الضريبة، وبعده «طيب والاختياري؟» في نفس المحادثة، وجاوب الاثنين صح بمصادرهم.

### الـ history
- آخر 4 رسائل من نفس المحادثة، بهالشكل:
```python
[{'role': 'user', 'content': 'كم حد التسجيل الإلزامي؟'},
 {'role': 'assistant', 'content': 'الجواب السابق...'}]
```
- الباك اند يحفظ الرسائل في Supabase، ويرسل آخر 4 مع كل سؤال.
- الراق يستخدمها عشان يفهم سؤال المتابعة بس، وما ياخذ منها معلومات.

### شكل `/ask` المتفق عليه
الطلب:
```json
{"query": "طيب والاختياري؟", "user_id": "u1", "conversation_id": "اختياري، ولو ما انرسل نسوي محادثة جديدة"}
```
الرد:
```json
{"conversation_id": "...", "status": "answered", "answer": "...", "sources": [{"id": "...", "title": "...", "url": "...", "page": 1}]}
```

### قيم `status`
| القيمة | المعنى |
|---|---|
| `answered` | جواب. لو فيه `sources` فهو من مصادر رسمية، ولو ما فيه فهو إرشاد عام ومكتوب عليه |
| `insufficient` | ما عنده مصدر، وما اخترع |
| `clarification` | يحتاج توضيح من المستخدم |
| `greeting` | سوالف أو سلام |
| `out_of_scope` | خارج النطاق |
| `forbidden` | طلب مرفوض (خصوصية، أو بيانات ممنوعة) |
| `unavailable` | OpenRouter ما رد. اعرض رسالة «حاول مرة ثانية»، والسيرفر ما يطيح |

### ملاحظات
- **المفتاح** في متغيرات السيرفر بس (`OPENROUTER_API_KEY`). لا في Supabase، ولا في الموقع.
- **أول تشغيل** ياخذ حوالي 15 ثانية يبني فهرس البحث، وبعدها ثانيتين إلى أربع.
- **وقت الجواب** غالبًا حوالي 7 ثواني، وأحيانًا يوصل 20 ثانية. خل مهلة الموقع (timeout) 60 ثانية.
- **سؤال واحد في نفس الوقت** بسبب الـ `lock`. يكفي للعرض. للاستخدام الحقيقي يحتاج تطوير بعدين.
- **ما ينحفظ شي** داخل الراق. الحفظ مسؤولية الباك اند.

---

## 3. لصقر في الموقع

صقر **ما يكلم Qwen مباشرة أبدًا**. يكلم الباك اند بس:
```
صقر (الموقع)  ←  الباك اند /ask  ←  الراق  ←  Qwen
```

مثال (JavaScript). بدّل `BACKEND_URL` برابط الباك اند:
```javascript
async function askSaqr(query, userId, conversationId) {
  const res = await fetch(`${BACKEND_URL}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, user_id: userId, conversation_id: conversationId }),
    signal: AbortSignal.timeout(60000),
  });
  return res.json(); // { conversation_id, status, answer, sources }
}
```

**وش يعرض صقر:**
- `answer` كنص.
- تحت الجواب: المصادر كروابط (`title` يفتح `url`).
- يحفظ `conversation_id` ويرسله مع السؤال اللي بعده، عشان الذاكرة تشتغل.
- لو `status` قيمته `unavailable` أو الطلب فشل: «صار خطأ، حاول مرة ثانية».

---

## جديد 7 ديسمبر
- صقر صار يعرف نتائج النماذج (ترتيب المجالات، والشكاوى، وأشهر الإطلاق) ودليل الموقع. البطاقات في `rag/model_cards.json`.
- لو أحد غيّر مخرجات الأعضاء: `.venv\Scripts\python.exe rag\build_model_cards.py` ثم شغّلوا الاختبارات.
- حُر (المستشار) شغال: يقرأ مجال المشروع وحقول الفكرة، ويجاوب من بطاقات النماذج وبطاقات صفحة المتطلبات (`rag/site_cards.json`). التصميم في `rag/HUR_DESIGN.md`.
- لو أحد غيّر الالتزامات أو البرامج في `site/js/data.js`: `.venv\Scripts\python.exe rag\build_site_cards.py` ثم شغّلوا الاختبارات.
- للباك اند: `/api/assistant` مع `role: "hur"` يمرر `context` للمحرك. مع صقر ما يمرره.
- ورقة العرض: `.venv\Scripts\python.exe rag\acceptance\run_demo.py` والسيرفر شغال. النتيجة في `rag/acceptance/DEMO.md`.

---

## حدود لازم تعرفونها
- فيه مواضيع ما عندنا لها مصادر (الزكاة، وضريبة الدخل، والتأمينات، وتراخيص السحابة)، فيقول فيها «ما عندي مصدر». هذا مقصود، مو خلل.
- الأجوبة قيّمها Claude، وما راجعها أي شخص للحين.
- التفاصيل والنتائج في `START_HERE.md` و`acceptance/REPORT.md`.
