# أبخص (Abkhas)


> **تشغيل المشروع خطوة بخطوة (ويندوز وماك):** [RUN_GUIDE.md](RUN_GUIDE.md)

منصة تقيس فرص توطين برامج الشركات (SaaS) في السعودية، وترشح للمؤسس المجال الأنسب له. ومعها مساعدين، **شاهين** و**حُر**، يجاوبون من مصادر رسمية.

## المجلدات
```
abkhas/
├── site/        الواجهة: HTML وCSS وJavaScript، بدون build
├── backend/     سيرفر واحد (FastAPI) يعرض الموقع، ويشغّل المساعد والتوصية
│   └── tests/   تستات السيرفر (ما تكلم OpenRouter ولا قاعدة البيانات)
├── rag/         المساعد الذكي (الراق). تفاصيله في rag/START_HERE.md وrag/HANDOFF.md
├── members/     شغل الأعضاء الأربعة: النوتبوكات والبيانات والمخرجات
│   ├── member01  الفجوة وشكاوى العملاء
│   ├── member02  توقع الطلب
│   ├── member03  التوصية (recommender.py) وترتيب الأولوية
│   └── member04  درجة الأنظمة
├── supabase/    ملفات SQL للجداول (001 المحادثات، 002 مشاريع المستخدم، 003 حذف الجداول القديمة: اختياري)
├── tools/       build_data_js.py: يحدّث site/js/data.js من مخرجات الأعضاء
├── Dockerfile   السيرفر كامل في حاوية وحدة للرفع (Render أو Railway أو Hugging Face)
└── .env.example أسماء المتغيرات المطلوبة، بدون قيم
```

## كيف الأجزاء مربوطة
```
المتصفح (site/)
   │  نفس الرابط، فما يحتاج CORS
   ▼
backend/main.py
   ├── /api/assistant  ← backend/assistant.py      ← rag/ (Qwen عن طريق OpenRouter)
   ├── /api/categories, /api/analyze, /api/classify, /api/recommend
   │                   ← backend/recommendation.py ← members/member03/recommender.py
   │                                                 ← مخرجات member01 وmember02 وmember04
   ├── /api/me/*       ← backend/auth.py (يتأكد من دخول المستخدم عن طريق Supabase Auth)
   │                   ← backend/storage.py: مشاريع المستخدم والمجالات المحفوظة
   └── ذاكرة المحادثات ← backend/storage.py        ← Supabase (أو الذاكرة لو ما فيه قاعدة بيانات)
```

- **الأرقام في الموقع:** لما السيرفر شغال، الموقع ياخذ الدرجات من `/api/categories`، يعني من مخرجات الأعضاء نفسها. وملف `site/js/data.js` نسخة احتياطية يستخدمها الموقع لو انفتح بدون سيرفر.
- **ذاكرة المساعد:** الموقع يرسل `conversation_id`، والسيرفر يحفظ الرسائل ويعطي المساعد آخر 4 منها. المساعد يستخدمها عشان يفهم سؤال المتابعة بس، مو كمصدر.
- **المستخدم المسجل:** الموقع يرسل توكن الدخول (`Authorization: Bearer`) مع كل طلب. السيرفر يتأكد منه عند Supabase، وبعدها يحفظ مشاريعه ومجالاته المحفوظة باسمه، ويربط محادثته فيه. الزائر بدون دخول تنحفظ بياناته في متصفحه بس.

## اللي يعدّل الواجهات بس
ما يحتاج تثبّت شي:
- افتح مجلد `site/` بـ Live Server في VS Code، أو افتح `index.html` مباشرة.
- الصفحات كلها تشتغل، والأرقام تجي من `site/js/data.js`.
- المساعد ما يرد بدون السيرفر، ويطلع رسالة إن الخدمة مو متاحة. هذا طبيعي.

**قواعد عشان ما ينكسر الربط:**
- كل الاتصال بالسيرفر في `site/js/api.js` (`API.*`). لا تكتب `fetch` في الصفحات.
- خل `<script src="config.js"></script>` قبل `js/api.js` في أي صفحة جديدة.
- لا تغيّر أسماء الحقول اللي ترجع من الـ API، مثل `priority` و`status` و`sources` و`conversation_id`. تقدر تشوفها كلها في `/docs`.

## التشغيل

### 1. البيئة (أول مرة)
Python 3.12 أو أحدث. من مجلد `abkhas`:

**ويندوز:**
```powershell
py -3.13 -m venv .venv
.venv\Scripts\python -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.venv\Scripts\python -m pip install -r backend\requirements.txt
```
**ماك:**
```bash
python3 -m venv .venv && source .venv/bin/activate
pip install torch && pip install -r backend/requirements.txt
```

### 2. المفاتيح
في متغيرات النظام، مو في ملف. الأسماء كلها في `.env.example`.

**ويندوز** (مرة وحدة، وبعدها سكّر الترمنال وافتحه من جديد):
```powershell
[Environment]::SetEnvironmentVariable("OPENROUTER_API_KEY", "المفتاح", "User")
```
**ماك:**
```bash
export OPENROUTER_API_KEY="المفتاح"
```

### 3. التشغيل
```powershell
.venv\Scripts\python -m uvicorn backend.main:app --port 8000
```
(على الماك: `python -m uvicorn backend.main:app --port 8000`)

افتح http://127.0.0.1:8000 للموقع، أو http://127.0.0.1:8000/docs لكل الـ API.

**أول تشغيل:**
- يحمّل موديل اللغة حق التوصية (MiniLM، حوالي 500 ميقا) مرة وحدة.
- المساعد يجهز خلال ثواني.
- تشيك على الحالة من `/api/health`.

### 4. التستات
```powershell
.venv\Scripts\python -m pytest backend\tests -q
.venv\Scripts\python -m pytest rag -q
```

## الـ API
| المسار | وش يسوي |
|---|---|
| `GET /api/health` | حالة المساعد (`ready` أو `loading` أو `error`) ومكان الحفظ (`supabase` أو `memory`) |
| `POST /api/assistant` | `{question, role: shaheen\|hur, conversation_id?}` ويرجع `{status, answer, sources, conversation_id}` |
| `GET /api/categories` | الدرجات النهائية لكل فئة: الأولوية والدرجات الأربع |
| `GET /api/categories/{code}` | أكثر الشكاوى، وأفضل شهر للإطلاق، والأنظمة بمصادرها |
| `POST /api/classify` | `{text}`: مجال الفكرة من وصفها |
| `POST /api/analyze` | `{category, ...}`: أولوية مجال الفكرة |
| `POST /api/recommend` | ملف المؤسس، ويرجع أنسب 3 مجالات مع الملاءمة والتكلفة |
| `GET /api/skills` | المهارات المعروفة |
| `GET /api/me/ideas` | مشاريع المستخدم المسجل (يحتاج دخول) |
| `PUT /api/me/ideas/{id}` | يحفظ مشروع أو يحدّثه (حد أقصى 100 مشروع، و50KB للمشروع) |
| `DELETE /api/me/ideas/{id}` | يحذف مشروع من مشاريع المستخدم نفسه بس |
| `GET /api/me/saved` · `PUT /api/me/saved` | المجالات المحفوظة `{codes: ["PM", ...]}` |
| `GET /config.js` | قيم Supabase العامة للموقع بس |

**قيم `status` في المساعد:**
| القيمة | المعنى |
|---|---|
| `answered` | جواب |
| `insufficient` | ما عنده مصدر |
| `clarification` | يحتاج توضيح |
| `greeting` | سوالف |
| `out_of_scope` | خارج النطاق |
| `forbidden` | طلب مرفوض |
| `unavailable` | الخدمة مو متاحة، والموقع يعرض رسالة |

## Supabase
1. **الجداول:** في Supabase افتح **SQL Editor**، والصق `supabase/001_conversations.sql`، واضغط **Run**. وبعده `supabase/002_user_data.sql` (مشاريع المستخدمين). بدون 002 يشتغل كل شي، بس المشاريع تبقى في المتصفح.
2. **ذاكرة المحادثات:** حط رابط قاعدة البيانات في متغير `DATABASE_URL`. تلقاه في Project Settings، بعدها Database، بعدها Connection string. هذا فيه كلمة سر قاعدة البيانات، فيبقى في السيرفر بس.
3. **تسجيل الدخول من الموقع:** `SUPABASE_URL` و`SUPABASE_ANON_KEY`. هذي قيم عامة، والسيرفر يعطيها للموقع عن طريق `/config.js`.
4. **التحقق من البريد عند التسجيل:** اضبط `DATABASE_URL` على نفس مشروع Supabase المستخدم لتسجيل الدخول. السيرفر يستخدمه للبحث في `auth.users` قبل إنشاء الحساب.

**قاعدة الأمان:** جداول Supabase مقفلة عن الـ Data API، والسيرفر بس يقرا ويكتب. لا تفتح جدول للموقع مباشرة إلا ومعه RLS وpolicy مكتوبة.

## الحالة الحين، والخطوات الجاية
**يشتغل:**
- الموقع والمساعدين (مع الذاكرة).
- الدرجات الحية، وتصنيف الفكرة، والتوصية.
- **مشاريع المستخدم والمجالات المحفوظة في السيرفر** للمسجلين (`/api/me/*` و`002_user_data.sql`). أول ما يسجل دخول، المشاريع اللي سواها كزائر في نفس المتصفح ترتفع لحسابه.
- **المحادثة مربوطة بالمستخدم** (`conversations.user_id`). محادثة المستخدم ما يكملها غيره، ومحادثة الزائر تبقى بدون اسم.
- **`site/js/data.js` يتولّد من مخرجات الأعضاء:** `python tools/build_data_js.py` (أو `--check` يوريك وش بيتغير بس). شغّله كل ما عضو حدّث مخرجاته.
- تستات السيرفر.

**الجاي:**
1. **أكثر من مستخدم في نفس الوقت:** المساعد يجاوب سؤال واحد في المرة (`lock`). بعدين: طابور أو أكثر من نسخة.
2. **الرفع على سيرفر:** الـ `Dockerfile` جاهز (تحت). باقي نختار المكان ونحط المفاتيح فيه.
3. **الجداول القديمة في Supabase:** إذا قررنا نحذفها، `supabase/003_drop_old_tables.sql` (اقرا الملاحظة اللي فوقه أول).

## الرفع (Deploy)
السيرفر كامل في حاوية وحدة:
```bash
docker build -t abkhas .
docker run --rm -p 8000:8000 -e OPENROUTER_API_KEY=... abkhas
```
- **Render أو Railway:** مشروع جديد من GitHub، ونوعه Docker. المفاتيح في Environment Variables بنفس أسماء `.env.example`.
- **Hugging Face Spaces:** Space جديد نوعه Docker، وضيف متغير `PORT=7860`، والمفاتيح في Secrets.
- **انتبه:** السيرفر يحتاج ذاكرة 2GB تقريباً (torch وMiniLM). الخطط المجانية الصغيرة ممكن ما تكفي، والبديل تعرضونه من لابتوب.

## قواعد الشغل
- بيانات حقيقية من مصادر بس.
- لا مفاتيح في الكود ولا في Git.
- كل عضو يعدّل في مجلده تحت `members/`. السيرفر يقرا مخرجاتهم من هناك.
- لو عضو غيّر مخرجاته، شغّل `python rag/build_model_cards.py` عشان شاهين يعرف الأرقام الجديدة. وإذا نسيت، يفشل تست في الراق ويذكّرك.
