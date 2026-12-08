# مصادر ناقصة (7 ديسمبر 2026)

## انضافت كبطاقات في `official_faq.json`
البطاقات نصوص منقولة حرفيًا من الصفحات الرسمية، وكتبها Claude. **ما راجعها أحد من الفريق للحين.**
- `SAIP_TRADEMARK_FEES`: رسوم ومدد تسجيل العلامة التجارية. المصدر: https://www.saip.gov.sa/en/services/trademarks/trademark-registration
- `SDB_ENTREPRENEURS_FINANCING`: مبلغ تمويل رواد الأعمال ومدته ورسومه وحالات المشروع. الشروط التفصيلية في تبويب ما انقرا، فما انحطت. المصدر: https://www.sdb.gov.sa/en/facilities-financing/financing-entrepreneurs
- `ZATCA_FAQ_*` (16 بطاقة، 8 ديسمبر): من صفحة الأسئلة الشائعة الرسمية لهيئة الزكاة والضريبة والجمارك: الاعتراض، وضريبة القيمة المضافة، وضريبة دخل الشركات، والزكاة. النص الحرفي (عربي وإنجليزي) في `zatca_faq_2026-12-08.json`، والبطاقات يبنيها `python rag/build_zatca_cards.py`. شلنا سؤال «الميزة التنافسية» لأن جوابه للحين يقول 5%، ونسب الزيت في سؤال نسبة ضريبة الدخل، وجملة عن مهلة انتهت في 2018. المصدر: https://zatca.gov.sa/ar/HelpCenter/FAQs/Pages/FAQArchiveEservices.aspx
- `HRSD_QIWA_CONTRACTS`: قوى منصة توثيق العقود، وتتزامن آليًا مع التأمينات. المصدر: https://www.hrsd.gov.sa/media-center/news/1171584

## ما قدرنا نجيبها آليًا (الفريق يحمّلها وينظفها في بايثون)
- **تنظيم الحوسبة السحابية، هيئة الاتصالات والفضاء والتقنية (CST):**
  - Cloud Computing Services Provisioning Regulations: https://www.cst.gov.sa/en/regulations-and-licenses/regulations/Document-1550
  - خدمة التسجيل: https://www.cst.gov.sa/en/business/services/Cloud-Computing-Registration
  - الموقع رفض الاتصال الآلي (وانعادت المحاولة 7 ديسمبر ورفض مرة ثانية).
  - تحتاجه أسئلة REG-07 وRET-03 (هل كل SaaS تحتاج ترخيص سحابة؟).
- **خطوات تسجيل مشترك في التأمينات (GOSI):**
  - https://www.gosi.gov.sa/GOSIOnline/news75&locale=ar_SA
  - الصفحة تطلع فاضية حتى في المتصفح (جربنا 7 ديسمبر).
  - يحتاجه سؤال REG-08.
- **نظام السجل التجاري الجديد:** النص الكامل للنظام. بطاقتا KB09_01 وKB09_02 تغطيان التجديد والتأكيد السنوي، بس بدون النص النظامي.
- **ضريبة الدخل والزكاة (تفصيلي):** انضافت أسئلة الهيئة الشائعة (فوق)، بس اللائحة التنفيذية للزكاة وضريبة الدخل للحين ناقصة. صفحة ضريبة الدخل تطلع «الصفحة غير موجودة».
