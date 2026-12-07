"""Meaning search through an OpenAI-compatible embeddings API (OpenRouter). Lexical search still runs without it.
Document vectors are cached on disk by text hash, so the corpus is embedded once.
"""
import hashlib, json, sys, time, urllib.error, urllib.request
from pathlib import Path
import numpy as np

MODEL = 'qwen/qwen3-embedding-8b'
# Qwen3 embedding expects an instruction on the query side only
QUERY_PREFIX = 'Instruct: Given a question from a Saudi startup founder, retrieve passages that answer it\nQuery: '


class Embedder:
    def __init__(self, base_url, api_key, model=MODEL, cache=Path(__file__).with_name('dense_cache.npz'), timeout=60):
        self.url = base_url.rstrip('/') + '/embeddings'
        self.headers = {'Content-Type': 'application/json', 'Authorization': f'Bearer {api_key}'}
        self.model, self.cache_path, self.timeout = model, Path(cache), timeout
        self.cache = {}
        if self.cache_path.exists():
            z = np.load(self.cache_path)
            if str(z['model']) == model:
                self.cache = dict(zip(z['keys'].tolist(), z['vectors']))
        self.queries = {}

    def _call(self, texts, timeout=None, tries=3):
        data = json.dumps({'model': self.model, 'input': texts}).encode('utf-8')
        for attempt in range(tries):
            try:
                req = urllib.request.Request(self.url, data=data, headers=self.headers, method='POST')
                with urllib.request.urlopen(req, timeout=timeout or self.timeout) as resp:
                    out = json.load(resp)
                break
            except urllib.error.HTTPError as e:
                if e.code in (429, 500, 502, 503) and attempt < tries - 1:
                    time.sleep(3 * (attempt + 1)); continue
                print(f'Embedding API error {e.code}', file=sys.stderr); raise
        vecs = np.array([d['embedding'] for d in sorted(out['data'], key=lambda d: d['index'])], dtype=np.float32)
        return vecs / np.linalg.norm(vecs, axis=1, keepdims=True)

    def documents(self, texts, batch=32):
        keys = [hashlib.sha1(t.encode('utf-8')).hexdigest() for t in texts]
        todo = [(k, t) for k, t in dict(zip(keys, texts)).items() if k not in self.cache]
        for i in range(0, len(todo), batch):
            part = todo[i:i + batch]
            for (k, _), v in zip(part, self._call([t for _, t in part])):
                self.cache[k] = v.astype(np.float16)
        if todo:
            np.savez(self.cache_path, model=self.model, keys=np.array(list(self.cache)), vectors=np.stack(list(self.cache.values())))
        return np.stack([self.cache[k] for k in keys]).astype(np.float32)

    def query(self, q, timeout=8):
        # The API sometimes takes 20+ s; callers fall back to keyword search, and a miss is remembered
        # so the three searches of one question do not each wait again.
        if q not in self.queries:
            try:
                self.queries[q] = self._call([QUERY_PREFIX + q[:2000]], timeout=timeout, tries=1)[0]
            except Exception:
                self.queries[q] = None
        if self.queries[q] is None:
            raise TimeoutError('query embedding unavailable')
        return self.queries[q]


def doc_text(title, text):
    return f'{title}\n{text}'[:3000]
