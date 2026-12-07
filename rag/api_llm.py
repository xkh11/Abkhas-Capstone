"""Generation through an OpenAI-compatible chat API (OpenRouter, LM Studio, vLLM)
in place of loading Qwen locally. Retrieval, citation checks and fallbacks stay unchanged.
"""
import json, re, sys, time, urllib.error, urllib.request

# Tuned for grounded answers: low randomness keeps numbers, dates and evidence IDs exact.
DEFAULTS = {'temperature': 0.5, 'top_p': 0.8, 'max_tokens': 2000, 'reasoning': 'off'}
# The fact check: deterministic, no thinking, and its reply is one line.
CHECKER = {'temperature': 0.0, 'top_p': 1.0, 'max_tokens': 200, 'reasoning': 'off'}
REASONING_MAX_TOKENS = 4096   # thinking tokens count against max_tokens, so allow more when it is on
THINK = re.compile(r'<think>.*?</think>', re.S)


class ApproxTokenizer:
    """Counts prompt tokens for the evidence budget without downloading the model's tokenizer.
    shortcut: about 2.5 characters per token (Arabic), which over-counts English; load the real tokenizer if the budget must be exact.
    """
    def apply_chat_template(self, messages, **kw):
        chars = sum(len(m['content']) for m in messages)
        return [0] * (chars * 2 // 5 + 8 * len(messages))


def request_body(model, messages, temperature, top_p, max_tokens, reasoning, openrouter):
    body = {'model': model, 'messages': messages, 'temperature': temperature, 'top_p': top_p, 'max_tokens': max_tokens}
    if openrouter:
        # the reasoning text comes back in a separate field, so the answer stays clean
        body['reasoning'] = {'effort': 'none'} if reasoning == 'off' else {'effort': reasoning, 'exclude': True}
    else:
        # LM Studio and vLLM read Qwen's own switch from the chat template
        body['chat_template_kwargs'] = {'enable_thinking': reasoning != 'off'}
    return body


def make_generator(base_url, model, api_key=None, temperature=DEFAULTS['temperature'], top_p=DEFAULTS['top_p'],
                   max_tokens=None, reasoning=DEFAULTS['reasoning'], timeout=180):
    if reasoning not in ('off', 'low', 'medium', 'high'):
        raise ValueError('reasoning must be off, low, medium or high')
    if max_tokens is None:
        max_tokens = DEFAULTS['max_tokens'] if reasoning == 'off' else REASONING_MAX_TOKENS
    url = base_url.rstrip('/') + '/chat/completions'
    headers = {'Content-Type': 'application/json'}
    if api_key:
        headers['Authorization'] = f'Bearer {api_key}'
    openrouter = 'openrouter.ai' in base_url

    def generate(messages):
        data = json.dumps(request_body(model, messages, temperature, top_p, max_tokens, reasoning, openrouter)).encode('utf-8')
        for attempt in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=headers, method='POST'), timeout=timeout) as resp:
                    out = json.load(resp)
                break
            except urllib.error.HTTPError as e:
                if e.code in (429, 500, 502, 503) and attempt < 2:
                    time.sleep(3 * (attempt + 1))
                    continue
                print(f'API error {e.code}: {e.read().decode("utf-8", "replace")[:300]}', file=sys.stderr)
                raise
            except urllib.error.URLError as e:
                print(f'Cannot reach {url}: {e.reason}', file=sys.stderr)
                raise
        text = out['choices'][0]['message'].get('content') or ''
        return THINK.sub('', text).strip()
    return generate
