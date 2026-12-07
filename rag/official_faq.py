"""Reviewed responses for known questions and narrowly matched topics; no model training or private data."""
import json,re,unicodedata
from pathlib import Path
from datetime import date,timedelta
from response_policy import language
from reviewed_topics import reviewed_topic
CHECKED=date(2026,12,6)
MAX_AGE=timedelta(days=30) # provisional refresh policy

def normalize(s):
    s=unicodedata.normalize('NFKC',s).casefold()
    s=re.sub(r'[\u064b-\u0652\u0670ـ]','',s).translate(str.maketrans('أإآى','اااي'))
    return ' '.join(re.findall(r'\w+',s))
def intellectual_property_query(question):
    return bool(re.search(
        r'\b(?:الملكي[هة]|ملكي[هة]) (?:الفكري[هة]|فكري[هة])\b'
        r'|\b(?:intellectual property|patents?|trademarks?|copyright)\b'
        r'|\b(?:براء[هة] اختراع|علام[هة] تجاري[هة]|حق المؤلف|حقوق المؤلف)\b',
        normalize(question),
    ))

def launch_readiness_query(question):
    q = normalize(question)
    return bool(
        re.search(r'\b(?:جاهز[هة]?|جاهزي[هة]|ready|readiness)\b', q)
        and re.search(r'\b(?:للاطلاق|الاطلاق|launch)\b', q)
        and re.search(r'\b(?:فكرتي|فكر[هة]|مشروعي|مشروع|منتجي|منتج|idea|product|business|startup)\b', q)
    )

class OfficialFAQ:
    def __init__(self,path=Path(__file__).with_name('official_faq.json'),today=date.today):
        self.today=today;self.index={};self.records={}
        for r in json.loads(Path(path).read_text(encoding='utf-8')):
            self.records[r['id']]=r
            for lang in ('ar','en'):
                for q in r['queries_'+lang]:
                    key=normalize(q)
                    if key in self.index:raise ValueError('Duplicate FAQ alias')
                    self.index[key]=r
    def answer(self, q, lang='auto'):
        if not CHECKED <= self.today() <= CHECKED + MAX_AGE:
            return None
        key = normalize(q)
        record = self.index.get(key)
        origin = 'curated_faq'
        if record is None:
            record = self.records.get(reviewed_topic(key))
            origin = 'reviewed_topic'
        if record is None:
            return None
        sources = [
            {
                **{key: source[key] for key in ('id', 'title', 'url', 'authority')},
                'checked_on': CHECKED.isoformat(),
                'evidence_type': source.get('evidence_type', 'curated_official_web_summary'),
            }
            for source in (record, *record.get('additional_sources', []))
        ]
        return {
            'status': 'answered',
            'answer': record[language(q, lang)],
            'sources': sources,
            'citation_support_verified': False,
            'answer_origin': origin,
            'proposed_project_update': None,
        }
