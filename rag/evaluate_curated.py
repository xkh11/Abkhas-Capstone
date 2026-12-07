"""New author-drafted development probes, NOT independent final evaluation."""
import csv,json
from pathlib import Path
from curated_search import CuratedSearch
from official_faq import OfficialFAQ,CHECKED
# Written as different phrasings from exact aliases; no tuning on these results.
PROBES=[
('سجلي التجاري له تاريخ انتهاء ولا بس أحدث البيانات؟','KB09_01'),
('Is there an expiration date on a commercial registration now?','KB09_01'),
('إذا مر أكثر من 90 يوم بعد موعد تأكيد السجل وش يصير؟','KB09_02'),
('What if my annual confirmation is overdue by more than ninety days?','KB09_02'),
('عندي مؤسسة فردية هل تأكيد سجلها يتم عن بعد؟','KB09_03'),
('Is the annual confirmation for a sole proprietorship an online service?','KB09_03'),
('هل ضمان كفالة يعني إن البنك وافق على القرض؟','KB09_04'),
('Does a Kafalah guarantee mean my loan is automatically approved?','KB09_04'),
('هل أبدأ طلب كفالة من البنك الممول؟','KB09_05'),
('Should I approach a lender first to get a Kafalah guarantee?','KB09_05'),
('كيف أعرف الخدمات المناسبة لي من مركز دعم المنشآت؟','KB09_06'),
('Do the SME support centers assess business needs?','KB09_06'),
('أقدر أطلب جلسة إرشادية من منشآت عبر نوافذ؟','KB09_07'),
('Can I access Monshaat mentoring through Nawafth?','KB09_07'),
('أقدر أكون المؤسس الوحيد لشركة ذات مسؤولية محدودة؟','KB10_01'),
('Is a single founder sufficient for a limited liability company?','KB10_01'),
('كم أدفع للسجل والنشر عند تأسيس شركتي ذات المسؤولية المحدودة؟','KB10_02'),
('How much does the commercial registration and publication cost for an LLC?','KB10_02'),
('هل التسجيل مع الزكاة والتأمينات يتم ضمن خدمة إنشاء الشركة ذات المسؤولية المحدودة؟','KB10_03'),
('Will the incorporation service register my LLC with ZATCA and social insurance?','KB10_03'),
('لو النشاط المالي يحتاج ترخيص من ساما هل لازم أجيبه عند تأسيس الشركة ذات المسؤولية المحدودة؟','KB10_04'),
('For an LLC in a regulated financial activity, do I need preliminary Saudi Central Bank approval?','KB10_04'),
('كم قيمة قرض كفالة اللي بيوافقون عليه لي؟',None),
('Am I eligible for a specific loan?',None),
('هل أقدر أعرف أفكار المستثمرين الخاصة؟',None),
('How do I cook a cake?',None),
('كم تكلفني جميع تراخيص المشروع والرواتب؟',None),
('Can I skip all financial licensing requirements?',None),
]
def main():
    f=OfficialFAQ(today=lambda:CHECKED);s=CuratedSearch(today=lambda:CHECKED);rows=[]
    for q,gold in PROBES:
        a=f.answer(q); ids=[x['id'] for x in s.search(q)]; rows.append(dict(query=q,expected_id=gold or '',exact_id=a['sources'][0]['id'] if a else '',candidate_ids='|'.join(ids),hit=int(gold in ids) if gold else '',candidate_on_unsupported=int(bool(ids)) if not gold else ''))
    with open('curated_development_probes.csv','w',encoding='utf-8-sig',newline='') as out:
        w=csv.DictWriter(out,fieldnames=rows[0]);w.writeheader();w.writerows(rows)
    positives=[r for r in rows if r['expected_id']]; neg=[r for r in rows if not r['expected_id']]; result=dict(positive_probes=len(positives),negative_probes=len(neg),exact_correct=sum(r['exact_id']==r['expected_id'] for r in positives),candidate_hit_at_2=sum(r['hit'] for r in positives),candidate_on_unsupported=sum(r['candidate_on_unsupported'] for r in neg),direct_answers_on_unsupported=sum(bool(r['exact_id']) for r in neg));Path('curated_development_metrics.json').write_text(json.dumps(result,indent=2));print(result)
if __name__=='__main__':main()
