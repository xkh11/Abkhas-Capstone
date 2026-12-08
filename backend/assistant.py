"""The RAG assistant (Shaheen and Hur): Qwen through OpenRouter, with the fact checker and meaning search.
The engine lives in ../rag and is used as it is; this file only loads it and shapes its answer."""
import os
import sys
import threading
from pathlib import Path

RAG = Path(__file__).resolve().parents[1] / 'rag'
SOURCE_FIELDS = ('id', 'title', 'url', 'authority', 'page', 'checked_on', 'verified_at')


class Assistant:
    def __init__(self, environ=os.environ):
        self.environ, self.engine, self.error = environ, None, None
        # Questions answered at the same time. The engine keeps no per-question state (checked 8 Dec 2026);
        # ASSISTANT_PARALLEL=1 brings back one question at a time.
        self.slots = threading.BoundedSemaphore(max(1, int(environ.get('ASSISTANT_PARALLEL', '3'))))
        # Seconds one model call may take; past it the visitor gets "unavailable" instead of a long wait.
        self.timeout = int(environ.get('ASSISTANT_TIMEOUT', '30'))

    @property
    def state(self):
        return 'ready' if self.engine else 'error' if self.error else 'loading'

    def load(self):
        try:
            key = self.environ.get('OPENROUTER_API_KEY')
            if not key:
                raise RuntimeError('OPENROUTER_API_KEY is not set')
            base = self.environ.get('OPENROUTER_BASE', 'https://openrouter.ai/api/v1')
            model = self.environ.get('ASSISTANT_MODEL', 'qwen/qwen3.6-27b')
            sys.path.insert(0, str(RAG))
            from engine import Retriever, PublicAssistant
            from api_llm import ApproxTokenizer, make_generator, CHECKER
            from dense import Embedder
            retriever = Retriever()
            engine = PublicAssistant(retriever, ApproxTokenizer(), make_generator(base, model, key, timeout=self.timeout),
                                     protocol='text', checker=make_generator(base, model, key, timeout=self.timeout, **CHECKER))
            engine.enable_dense(Embedder(base, key))
            self.engine = engine
        except Exception as e:  # the site keeps working; the assistant answers "unavailable"
            self.error = f'{type(e).__name__}: {e}'

    def ask(self, question, history, role='shaheen', project=None, wait=120):
        """Returns the answer, or None when every slot stays taken longer than `wait` seconds."""
        if not self.slots.acquire(timeout=wait):
            return None
        try:
            request = {'query': question, 'history': history, 'role': role}
            if role == 'hur' and project:
                request['idea_profile'] = project  # the engine keeps only its allowed fields, and stores none
            r = self.engine.answer(request)
        finally:
            self.slots.release()
        sources = [{k: s[k] for k in SOURCE_FIELDS if s.get(k) not in (None, '')} for s in r.get('sources') or []]
        return {'status': r.get('status') or 'insufficient', 'answer': r.get('answer') or '', 'sources': sources}
