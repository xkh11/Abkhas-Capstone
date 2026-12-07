"""Conservative phrase-level bilingual retrieval bridge. Not an answer generator."""
import re
from stage1 import norm

def variants(question):
    q=norm(question)
    # Require both topic and action; avoid adding generic Saudi/requirements tokens.
    if re.search(r'\b(?:personal data|personal information|pdpl)\b',q) and re.search(r'\b(?:transfer\w*|disclos\w*|send\w*|export\w*|mov\w*)\b',q) and re.search(r'\b(?:outside|abroad|overseas|cross.border|international|foreign)\b',q):
        suffix=''
        if re.search(r'\b(?:risk|assessment)\b',q):suffix=' تقويم مخاطر'
        elif re.search(r'\b(?:adequacy|adequate|countries|country)\b',q):suffix=' مستوى الحماية المناسب الدول'
        elif re.search(r'\b(?:safeguard\w*|contractual|exemption\w*)\b',q):suffix=' الضمانات المناسبة البنود التعاقدية القياسية الإعفاء'
        else:
            return ['نقل البيانات الشخصية خارج المملكة الأحكام العامة الحد الأدنى اللازم الأمن الوطني',
                    'نقل البيانات الشخصية خارج المملكة الأغراض الأخرى لنقل البيانات الشخصية',
                    'نقل البيانات الشخصية خارج المملكة الضمانات المناسبة مستوى الحماية المناسب']
        return ['نقل البيانات الشخصية خارج المملكة'+suffix]
    return []

def llc_setup(question):
    q=norm(question)
    llc=re.search(r'\b(?:llc|limited liability compan(?:y|ies))\b|شركه ذات مسووليه محدوده|شركه ذات مسوليه محدوده',q)
    setup=re.search(r'\b(?:establish\w*|incorporat\w*|set up|start\w*|form\w*|register\w*|setup|steps|process)\b|تاسيس|اوسس|اسس|افتح|خطوات|اجراءات|انشاء',q)
    # Do not answer unrelated questions about an LLC using a setup guide.
    exclusion=re.search(r'\b(?:fees?|cost\w*|tax\w*|eligib\w*|audit\w*|capital|one person|single founder|alone|close|dissolv\w*|bank|licen[cs]\w*)\b|رسوم|تكلف|ضريب|اهلي|مراجع|راس المال|شخص واحد|لحالي|اغلاق|تصفي|ترخيص|البنك',q)
    return bool(llc and setup and not exclusion)
