"""Build a mathematical formulation from statement.txt using Ollama or a compatible API."""

import argparse
import getpass
import json
import os
from pathlib import Path
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request


INSTRUCTIONS = """Formulate the optimization problem described in the user's statement.
Use the statement as the sole source of task-specific facts. Write in its language.
Define the sets, parameters, decision variables and their domains. State the
objective and its direction, and express each business rule as a constraint.
If the statement leaves a modeling assumption open, identify it explicitly.
Return the mathematical formulation as Markdown with LaTeX equations."""

class NoRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None  # Keep the statement and credentials on the chosen endpoint.


def base_url(value):
    parts = urlsplit(value)
    if (parts.scheme not in ('http', 'https') or not parts.hostname or
            parts.username is not None or parts.password is not None or
            parts.query or parts.fragment or any(c.isspace() for c in value)):
        raise ValueError('Enter an http(s) base URL without credentials, query parameters or a fragment.')
    return value.rstrip('/')


def request_json(url, payload=None, *, key='', timeout=900):
    headers = {'Accept': 'application/json'}
    body = None
    if payload is not None:
        headers['Content-Type'] = 'application/json'
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    if key:
        if not key.isascii() or any(not c.isprintable() for c in key):
            raise ValueError('The API key contains invalid characters.')
        headers['Authorization'] = 'Bearer ' + key
    request = Request(url, data=body, headers=headers)
    with build_opener(NoRedirects).open(request, timeout=timeout) as response:
        result = json.load(response)
    if not isinstance(result, dict) or 'error' in result:
        raise ValueError('The model service returned an invalid response or reported an error.')
    return result


def setting(variable, prompt, default=''):
    value = os.getenv(variable, '').strip()
    if not value:
        try:
            value = input(prompt).strip()
        except EOFError:
            value = ''
    value = value or default
    if not value:
        raise ValueError(f'Enter a value at the prompt or set {variable}.')
    return value


def cached_models(host):
    print('Connecting to Ollama...')
    deadline = time.monotonic() + 75
    while True:
        try:
            result = request_json(host + '/api/tags', timeout=4)
            break
        except HTTPError as exc:
            if exc.code not in (502, 503, 504):
                raise
        except (URLError, TimeoutError, ConnectionError):
            pass
        if time.monotonic() >= deadline:
            raise ValueError('Ollama did not start in time. Check docker compose logs ollama.')
        time.sleep(1)
    entries = result.get('models')
    if not isinstance(entries, list):
        raise ValueError('Ollama did not return its list of installed models.')
    return {m.get('name') for m in entries if isinstance(m, dict)}


def local_reply(messages):
    model = setting('MODEL_NAME', 'Ollama model [qwen2.5:1.5b]: ', 'qwen2.5:1.5b')
    host = base_url(os.getenv('OLLAMA_HOST') or 'http://ollama:11434')
    cached = cached_models(host)
    if model not in cached and model + ':latest' not in cached:
        print('Downloading the selected model. The first download can take several minutes...')
        pulled = request_json(host + '/api/pull', {'model': model, 'stream': False}, timeout=3600)
        if pulled.get('status') != 'success':
            raise ValueError('Ollama did not confirm that the model download completed.')
    print('Generating the mathematical model...')
    reply = request_json(host + '/api/chat', {'model': model, 'messages': messages, 'stream': False})
    if reply.get('done') is not True or reply.get('done_reason') != 'stop':
        raise ValueError('Ollama did not finish the formulation. No output was saved.')
    return reply.get('message')


def api_reply(messages):
    base = base_url(setting('MODEL_BASE_URL', 'API base URL (including /v1 if required): '))
    model = setting('MODEL_NAME', 'API model ID: ')
    key = os.getenv('MODEL_API_KEY', '')
    if not key and sys.stdin.isatty():
        key = getpass.getpass('API key (hidden; press Enter if unused): ')
    url = base if base.endswith('/chat/completions') else base + '/chat/completions'
    print('Sending the problem statement to the selected API...')
    reply = request_json(url, {'model': model, 'messages': messages, 'stream': False}, key=key)
    choices = reply.get('choices')
    if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
        raise ValueError('The API returned no completion.')
    if choices[0].get('finish_reason') != 'stop':
        raise ValueError('The API did not finish the formulation. No output was saved.')
    return choices[0].get('message')


def save_formulation(text):
    with tempfile.NamedTemporaryFile(dir='.', prefix='.ortopia-', delete=False) as tmp:
        staged = Path(tmp.name)
    try:
        staged.write_text(text.rstrip() + '\n', encoding='utf-8')
        number = 1
        while True:
            target = Path('formulation.md' if number == 1 else f'formulation-{number}.md')
            try:
                with target.open('xb'):
                    pass
            except FileExistsError:
                number += 1
                continue
            break
        try:
            try:
                os.replace(staged, target)
            except PermissionError:
                # Windows can briefly hold the name during concurrent reservations.
                time.sleep(.15)
                os.replace(staged, target)
        except BaseException:
            target.unlink(missing_ok=True)
            raise
        return target
    finally:
        staged.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--api', action='store_true', help='use a chat completions API instead of local Ollama')
    args = parser.parse_args()
    path = Path('statement.txt')
    if not path.is_file():
        raise ValueError('Save your UTF-8 problem description as statement.txt next to compose.yaml.')
    statement = path.read_text(encoding='utf-8-sig')
    if not statement.strip():
        raise ValueError('statement.txt is empty. Paste the problem description, then run again.')
    messages = [{'role': 'system', 'content': INSTRUCTIONS}, {'role': 'user', 'content': statement}]
    message = api_reply(messages) if args.api else local_reply(messages)
    if not isinstance(message, dict) or message.get('refusal') or message.get('tool_calls'):
        raise ValueError('The model did not return a mathematical formulation.')
    text = message.get('content')
    if not isinstance(text, str) or not text.strip():
        raise ValueError('The model returned no formulation text.')
    print('Saved', save_formulation(text))


if __name__ == '__main__':
    try:
        main()
    except HTTPError as exc:
        sys.exit(f'The service returned HTTP {exc.code}. Check the endpoint, model and credentials.')
    except (URLError, TimeoutError, ConnectionError):
        sys.exit('The model service could not be reached or timed out.')
    except UnicodeDecodeError:
        sys.exit('The statement or the service response is not valid UTF-8.')
    except json.JSONDecodeError:
        sys.exit('The service returned invalid JSON.')
    except (ValueError, OSError) as exc:
        sys.exit(str(exc))
