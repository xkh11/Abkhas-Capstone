# دليل تشغيل أبخص (ويندوز وماك)

دليل واحد للفريق كله. الأقسام 1 إلى 3 **مرة وحدة لكل جهاز**، والقسم 4 **كل مرة** تبون تشغلون المشروع.

---

## 0. قبل كل شي
- **Python 3.12.** لا تستخدمون 3.13 أو أحدث، لأن بعض المكتبات ما تدعمها.
  - ويندوز: `py -0` يوريك النسخ اللي عندك، ولازم تكون فيها `3.12`. إذا ما فيه، نزلها من python.org وفعّل **Add python.exe to PATH**.
  - ماك: `python3.12 --version`. إذا ما فيه: `brew install python@3.12`.
- **Git** و**VS Code**.
- **المتغيرات الأربعة:** ياخذها كل واحد من الفريق في محادثة خاصة. لا تنحط في الكود ولا في GitHub.

---

## 1. نزّل المشروع (مرة وحدة)

| ويندوز (PowerShell) | ماك (Terminal) |
|---|---|
| `cd "$HOME\Downloads"` | `cd ~/Downloads` |
| `git clone https://github.com/xkh11/Abkhas-Capstone.git` | `git clone https://github.com/xkh11/Abkhas-Capstone.git` |
| `cd Abkhas-Capstone` | `cd Abkhas-Capstone` |

افتح المجلد في VS Code من **File** ثم **Open Folder**، وبعدها افتح الترمنال من **Terminal** ثم **New Terminal**.
تأكد إنك في المكان الصح: لازم تشوف `backend` و`site` و`rag` لما تكتب `dir` (ويندوز) أو `ls` (ماك).

---

## 2. جهّز البيئة (مرة وحدة، تاخذ 5 إلى 10 دقايق)

**ويندوز:**
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install torch --index-url https://download.pytorch.org/whl/cpu
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
```

**ماك:**
```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install torch
pip install -r backend/requirements.txt
```

إذا خلص بدون سطر أحمر فيه `ERROR`، فالبيئة جاهزة.

---

## 3. حط المتغيرات الأربعة (مرة وحدة)

| المتغير | وش هو | سري؟ |
|---|---|---|
| `OPENROUTER_API_KEY` | مفتاح المساعد (شاهين وحر) | نعم |
| `DATABASE_URL` | رابط قاعدة Supabase (Session pooler)، وفيه كلمة المرور | نعم |
| `SUPABASE_URL` | رابط المشروع، بالشكل `https://xxxx.supabase.co` بدون أي شي بعد `.co` | لا |
| `SUPABASE_ANON_KEY` | مفتاح anon أو publishable (مو service_role) | لا |

**ويندوز:** حط القيمة مكان `...` وخل علامات التنصيص:
```powershell
[Environment]::SetEnvironmentVariable("OPENROUTER_API_KEY", "...", "User")
[Environment]::SetEnvironmentVariable("DATABASE_URL", "...", "User")
[Environment]::SetEnvironmentVariable("SUPABASE_URL", "...", "User")
[Environment]::SetEnvironmentVariable("SUPABASE_ANON_KEY", "...", "User")
```
بعدها **سكّر VS Code كامل وافتحه**. سكّر البرنامج كله، مو الترمنال بس.

**ماك:**
```bash
echo 'export OPENROUTER_API_KEY="..."' >> ~/.zshrc
echo 'export DATABASE_URL="..."' >> ~/.zshrc
echo 'export SUPABASE_URL="..."' >> ~/.zshrc
echo 'export SUPABASE_ANON_KEY="..."' >> ~/.zshrc
source ~/.zshrc
```

**تأكد إنها وصلت.** هذا الأمر يقول موجود أو ناقص بدون ما يطبع القيم:

ويندوز:
```powershell
"OPENROUTER_API_KEY","DATABASE_URL","SUPABASE_URL","SUPABASE_ANON_KEY" | % { "$_ : " + $(if ((Get-Item "env:$_" -ErrorAction SilentlyContinue).Value) {"موجود"} else {"ناقص"}) }
```
ماك:
```bash
for v in OPENROUTER_API_KEY DATABASE_URL SUPABASE_URL SUPABASE_ANON_KEY; do printenv $v >/dev/null && echo "$v : موجود" || echo "$v : ناقص"; done
```

---

## 4. التشغيل (كل مرة)

**1. اسحب آخر نسخة:**
```
git pull origin main
```

**2. شغّل السيرفر:**

ويندوز:
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --port 8000
```
ماك:
```bash
source .venv/bin/activate
python -m uvicorn backend.main:app --port 8000
```

انتظر لين يطلع `Uvicorn running on http://127.0.0.1:8000`. **خل الترمنال مفتوح**، لأن قفله يوقف السيرفر.

**3. افتح الموقع:** http://127.0.0.1:8000

**4. للإيقاف:** اضغط **Ctrl + C** في الترمنال.

---

## 5. تأكد إن كل شي مربوط
افتح http://127.0.0.1:8000/api/health

| اللي تشوفه | معناه |
|---|---|
| `"assistant": "loading"` | المساعد للحين يجهز. أول تشغيل ياخذ دقايق، فحدّث الصفحة بعد شوي |
| `"assistant": "ready"` | المساعد جاهز |
| `"storage": "supabase"` | المحادثات تنحفظ في القاعدة |
| `"login": true` | تسجيل الدخول حقيقي عن طريق Supabase |
| `"user_data": true` | مشاريع المستخدم تنحفظ في القاعدة |

---

## 6. لو صار شي
| المشكلة | الحل |
|---|---|
| `No suitable Python runtime found` | Python 3.12 مو مثبت. ارجع للقسم 0 |
| `The module '.venv' could not be loaded` | البيئة ما انسوت، أو أنت في مجلد غلط. ارجع للقسم 2، ولاحظ `.\` في أول الأمر |
| `error while attempting to bind on address ... 8000` | فيه سيرفر ثاني شغال. وقّفه بـ Ctrl + C في الترمنال الثاني، أو في ويندوز: `Get-NetTCPConnection -LocalPort 8000 \| % { Stop-Process -Id $_.OwningProcess -Force }`. وفي الماك: `lsof -ti:8000 \| xargs kill` |
| `"assistant": "error"` | مفتاح OpenRouter مو واصل. تأكد بأمر القسم 3، وفي ويندوز سكّر VS Code كامل وافتحه |
| شاهين يقول «غير متاح» و`assistant` جاهز | انتظر دقيقة (أكثر من 8 أسئلة في الدقيقة ممنوع)، أو المفتاح رصيده خلص |
| `"storage": "memory"` | `DATABASE_URL` ناقص أو غلط. شوف `storage_note` في نفس الصفحة |
| `Invalid path specified in request URL` وقت التسجيل | `SUPABASE_URL` فيه شي زيادة بعد `.co` |
| `"login": false` | `SUPABASE_URL` أو `SUPABASE_ANON_KEY` ناقص |
| `No module named ...` | البيئة ناقصة. أعد آخر أمرين في القسم 2 |

---

## 7. قواعد الشغل مع بعض
1. **قبل ما تبدأ أي تعديل:** `git pull origin main`.
2. **كل تعديل في فرع باسمك،** وبعدها Pull Request. لا أحد يرفع على `main` مباشرة.
3. **الرفع من موقع GitHub:** اسحب **الملفات اللي داخل** المجلد، مو المجلد نفسه، وإلا بتنحط في مجلد جديد.
4. **المفاتيح وكلمات المرور ما تنرفع أبد.**
5. **إذا أحد ضاف ملف SQL جديد في `supabase/`:** يتشغل مرة وحدة في Supabase، من SQL Editor ثم Run.
