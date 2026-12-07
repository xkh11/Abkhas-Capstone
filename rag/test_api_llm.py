import json, threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from api_llm import ApproxTokenizer, make_generator, request_body

seen = []

class Fake(BaseHTTPRequestHandler):
    def do_POST(self):
        seen.append((self.path, self.headers.get('Authorization'), json.loads(self.rfile.read(int(self.headers['Content-Length'])))))
        body = json.dumps({'choices': [{'message': {'content': '<think>plan</think>\nالجواب.\nSOURCES: A1'}}]}).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass

def serve():
    s = HTTPServer(('127.0.0.1', 0), Fake)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s

def test_generator_sends_settings_and_strips_thinking():
    s = serve()
    gen = make_generator(f'http://127.0.0.1:{s.server_port}/v1', 'qwen-test', 'k', temperature=0.2, reasoning='off')
    assert gen([{'role': 'user', 'content': 'سؤال'}]) == 'الجواب.\nSOURCES: A1'
    path, auth, body = seen[-1]
    assert path == '/v1/chat/completions' and auth == 'Bearer k'
    assert body['temperature'] == 0.2 and body['max_tokens'] == 2000
    assert body['chat_template_kwargs'] == {'enable_thinking': False}
    s.shutdown()

def test_openrouter_reasoning_switch():
    m = [{'role': 'user', 'content': 'q'}]
    assert request_body('m', m, 0.2, 0.8, 768, 'off', True)['reasoning'] == {'effort': 'none'}
    assert request_body('m', m, 0.2, 0.8, 4096, 'low', True)['reasoning'] == {'effort': 'low', 'exclude': True}

def test_reasoning_gets_more_tokens():
    s = serve()
    make_generator(f'http://127.0.0.1:{s.server_port}/v1', 'm', reasoning='medium')([{'role': 'user', 'content': 'q'}])
    assert seen[-1][2]['max_tokens'] == 4096 and seen[-1][1] is None
    s.shutdown()

def test_tokenizer_counts_grow_with_text():
    t = ApproxTokenizer()
    assert len(t.apply_chat_template([{'role': 'user', 'content': 'ا' * 1000}])) > len(t.apply_chat_template([{'role': 'user', 'content': 'ا' * 10}]))
