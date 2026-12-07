"""Local browser input and output for terminals with limited Arabic rendering."""
from html import escape
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Lock
from urllib.parse import parse_qs
import webbrowser


def page(question='', result=None):
    response = ''
    if result is not None:
        links = []
        for source in result.get('sources', []):
            url = str(source.get('url', ''))
            title = escape(str(source.get('title') or source.get('id') or url))
            if url.startswith(('https://', 'http://')):
                title = f'<a href="{escape(url)}">{title}</a>'
            checked = source.get('verified_at') or source.get('checked_on')
            when = f' <small>(آخر تحقق من المصدر: {escape(str(checked))})</small>' if checked else ''
            links.append(f'<li dir="auto">{title}{when}</li>')
        sources = '<h2>المصادر</h2><ul>' + ''.join(links) + '</ul>' if links else ''
        response = f'<section><h2>الإجابة</h2><p class="answer" dir="auto">{escape(result["answer"])}</p>{sources}</section>'
    return f"""<!doctype html>
<html lang="ar" dir="rtl">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>أبخص</title>
<style>
body {{ margin: 3rem auto; padding: 0 1.25rem; max-width: 42rem; font: 1rem/1.7 system-ui; color: #172b24; background: #f5f7f5 }}
textarea, button {{ display: block; font: inherit; margin-top: .5rem; box-sizing: border-box }}
textarea {{ width: 100%; padding: .75rem; border: 1px solid #657972; border-radius: .5rem }}
button {{ background: #174536; color: white; border: 0; border-radius: .5rem; padding: .45rem 1.2rem; cursor: pointer }}
button:disabled {{ opacity: .6; cursor: wait }}
section {{ margin-top: 1.5rem; background: white; padding: 1rem 1.25rem; border-radius: .5rem }}
h2 {{ font-size: 1rem; margin: 0 }}
.answer {{ white-space: pre-wrap; overflow-wrap: anywhere }}
.asked {{ margin: 1.5rem 0 0; font-weight: 600; white-space: pre-wrap; overflow-wrap: anywhere }}
#new {{ background: transparent; color: #174536; border: 1px solid #174536 }}
li {{ overflow-wrap: anywhere }}
</style>
<main>
<h1>أبخص</h1>
<form method="post" action="/">
<label for="question">اكتب سؤالك</label>
<textarea id="question" name="question" dir="auto" rows="3" maxlength="4000" required>{escape(question)}</textarea>
<button type="submit">إرسال</button>
</form>
<button type="button" id="new">محادثة جديدة</button>
<p id="request-status" role="status"></p>
<div id="result">{response}</div>
</main>
<script>
const form = document.querySelector('form');
const button = form.querySelector('button');
const status = document.querySelector('#request-status');
const result = document.querySelector('#result');
// The last four messages go with each question so follow-ups make sense; nothing is stored after the page closes.
let history = [];
document.querySelector('#new').addEventListener('click', () => {{ history = []; result.replaceChildren(); status.textContent = ''; form.question.focus(); }});
// Enter sends; Shift+Enter adds a new line
form.question.addEventListener('keydown', (event) => {{
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {{ event.preventDefault(); form.requestSubmit(); }}
}});

form.addEventListener('submit', async (event) => {{
    event.preventDefault();
    if (button.disabled) return;
    const body = new URLSearchParams(new FormData(form));
    body.set('history', JSON.stringify(history));
    const asked = form.question.value.trim();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    button.disabled = true;
    status.textContent = 'أبخص يجهّز الجواب…';
    try {{
        const response = await fetch('/', {{method: 'POST', body, signal: controller.signal}});
        if (response.status === 409) {{
            status.textContent = 'أبخص ما زال يعالج سؤالًا سابقًا. حاول بعد قليل.';
        }} else if (!response.ok) {{
            status.textContent = 'تعذّر إرسال السؤال. جرّب مرة ثانية.';
        }} else {{
            const page = new DOMParser().parseFromString(await response.text(), 'text/html');
            const section = page.querySelector('#result section');
            const question = document.createElement('p');
            question.className = 'asked';
            question.dir = 'auto';
            question.textContent = asked;
            result.append(question, section);
            history = history.concat({{role: 'user', content: asked}}, {{role: 'assistant', content: section.querySelector('.answer').textContent}}).slice(-4);
            form.question.value = '';
            section.scrollIntoView({{block: 'nearest'}});
            status.textContent = '';
        }}
    }} catch (error) {{
        status.textContent = error.name === 'AbortError'
            ? 'طال وقت معالجة السؤال. إذا استمر التأخير، أعد تشغيل أبخص.'
            : 'انقطع الاتصال بأبخص. تأكد أن البرنامج ما زال شغّالًا.';
    }} finally {{
        clearTimeout(timer);
        button.disabled = false;
    }}
}});
</script>
"""


def read_history(raw):
    """The browser's last messages; anything malformed counts as no history."""
    try:
        history = json.loads(raw)
    except ValueError:
        return []
    return history[-4:] if isinstance(history, list) else []


def serve(answer, port=0):
    model_lock = Lock()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def show(self, question='', result=None):
            body = page(question, result).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path == '/':
                self.show()
            else:
                self.send_error(404)

        def do_POST(self):
            if self.path != '/':
                self.send_error(404)
                return
            if self.headers.get('Origin') != f'http://127.0.0.1:{self.server.server_port}':
                self.send_error(403)
                return
            try:
                size = int(self.headers.get('Content-Length', '0'))
                if not 0 < size <= 50000:
                    raise ValueError
                fields = parse_qs(self.rfile.read(size).decode('utf-8'))
                question = fields.get('question', [''])[0].strip()
                if not 0 < len(question) <= 4000:
                    raise ValueError
                history = read_history(fields.get('history', ['[]'])[0])
            except ValueError:
                self.send_error(400)
                return
            if not model_lock.acquire(blocking=False):
                self.send_error(409)
                return
            try:
                result = answer(question, history)
            finally:
                model_lock.release()
            self.show(question, result)

    with ThreadingHTTPServer(('127.0.0.1', port), Handler) as server:
        url = f'http://127.0.0.1:{server.server_port}'
        print(f'Abkhas: {url} (Ctrl+C to stop)', flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
