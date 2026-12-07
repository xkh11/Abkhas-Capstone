"""Small reviewed procedural evidence addition, derived from user-supplied MoC guide, p. 2."""
from query_bridge import llc_setup
from datetime import date
GUIDE={
'id':'GUIDE_LLC_P02',
'title':'دليل خدمة تأسيس شركة ذات مسؤولية محدودة — الإصدار 1',
'url':'https://mc.gov.sa/ar/eservices/Pages/ServiceDetails.aspx?sID=99',
'page':2,
'legal_status':'procedural_guide_not_law',
'evidence_type':'source_page_summary',
'source_file':'99.pdf',
'publication_date':'2025-05-29',
'checked_on':'2026-12-06',
'current_procedure_verified':False,
 'text':('وفق دليل الخدمة (تحديث 29 مايو 2025، ص 2): الدخول عبر النفاذ الوطني أو مسار تسجيل المستثمرين الذين لا يحملون هوية أو إقامة سعودية. اختيار خدمة تأسيس شركة ذات مسؤولية محدودة عبر الخدمات الإلكترونية وبدء العمل التجاري. تحديد نوع ومدة السجل ومقر الشركة والموافقة على الشروط. إدخال الأنشطة والأغراض والتراخيص إن وجدت، وبيانات الشركاء والاسم التجاري والسنة المالية والعنوان والتواصل. تحديد رأس المال وتوزيع الحصص والأرباح والخسائر، وتعيين الإدارة والصلاحيات، وتحديد بنود العقد. مراجعة الطلب وإرساله، ثم موافقة الأطراف عبر الرابط ورمز التحقق، والدفع وإتمام الطلب ومتابعة التسجيل لدى الجهات المرتبطة. هذه خطوات الدليل وليست تأكيداً على اكتمال التراخيص أو الأهلية الحالية.\n'
'English summary of the service guide dated 29 May 2025, page 2: Sign in through national access or the separate investor sign-in where applicable. Choose the LLC incorporation service under starting a business. Enter registration and office details, accept conditions, select activities and provide licences where applicable, founders, trade name, financial year, address and contacts. Enter capital, shares, profit/loss distribution, management powers and contract provisions. Review and submit the application, obtain the parties’ approval, pay and complete the application and related registrations. This is a dated procedural guide, not proof of current eligibility or all licensing requirements.')}

def search(q):
    return [dict(GUIDE)] if llc_setup(q) else []
