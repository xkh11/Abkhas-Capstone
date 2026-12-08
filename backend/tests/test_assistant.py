"""The assistant answers several questions at once, up to ASSISTANT_PARALLEL."""
import threading

from backend.assistant import Assistant


class FakeEngine:
    def __init__(self, barrier=None, hold=None):
        self.barrier, self.hold = barrier, hold

    def answer(self, request):
        if self.barrier:
            self.barrier.wait(timeout=5)  # breaks unless all the questions run at the same time
        if self.hold:
            self.hold.wait(timeout=5)
        return {'status': 'answered', 'answer': request['query'], 'sources': []}


def test_three_questions_run_together():
    a = Assistant({'ASSISTANT_PARALLEL': '3'})
    a.engine = FakeEngine(barrier=threading.Barrier(3))
    results = [None] * 3

    def one(i):
        results[i] = a.ask(f'q{i}', [])

    threads = [threading.Thread(target=one, args=(i,)) for i in range(3)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(10)
    assert [r['answer'] for r in results] == ['q0', 'q1', 'q2']


def test_a_question_past_the_limit_gets_busy():
    hold = threading.Event()
    a = Assistant({'ASSISTANT_PARALLEL': '1'})
    a.engine = FakeEngine(hold=hold)
    first = threading.Thread(target=a.ask, args=('first', []))
    first.start()
    try:
        assert a.ask('second', [], wait=0.2) is None
    finally:
        hold.set()
        first.join(5)


def test_the_default_is_three():
    assert Assistant({}).slots._value == 3


def test_the_model_call_gives_up_after_thirty_seconds_by_default():
    assert Assistant({}).timeout == 30 and Assistant({'ASSISTANT_TIMEOUT': '20'}).timeout == 20
