"""Generate a mathematical formulation or solver source using Ollama or a compatible API."""

import argparse
import ast
import getpass
import json
import os
from pathlib import Path
import re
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

SOLVER_INSTRUCTIONS = """Write Python 3 code defining solve(instance). The argument
is the parsed JSON instance for the optimization problem in problem.txt.
Return a dictionary: {"solution": decisions, "objective": objective_value}.
Use the decision format requested by the problem; compute the finite numeric
objective from those decisions. Implement the actual optimization with Python's
standard library. Derive finite search bounds from the input, test feasibility,
and ensure every loop terminates. The solver has 120 seconds. Do not hard-code
the supplied instance, a solution, or a reference value. Provide only imports,
helpers and the complete solve(instance) function. The runner handles all file
and JSON I/O: do not read files, print, or add a command-line entry point."""

SOLVER_DRIVER = '''if __name__ == "__main__":
    import json
    import math
    import sys

    with open(sys.argv[1], encoding="utf-8-sig") as source:
        result = solve(json.load(source))
    if isinstance(result, dict) and "objective" in result:
        objective = result["objective"]
        if "solution" in result:
            solution = result["solution"]
        else:
            solution = {k: v for k, v in result.items() if k != "objective"} or None
    elif isinstance(result, (tuple, list)) and len(result) == 2:
        solution, objective = result
    else:
        sys.exit("solve(instance) must return decisions and an objective.")
    if solution is None or type(objective) not in (int, float) or (
        isinstance(objective, float) and not math.isfinite(objective)
    ):
        sys.exit("Expected a non-null solution and a finite numeric objective.")
    print(json.dumps({"solution": solution, "objective": objective}, allow_nan=False))
'''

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


def local_reply(messages, *, solver=False):
    default_model = 'qwen2.5-coder:3b' if solver else 'qwen2.5:1.5b'
    model = setting('MODEL_NAME', f'Ollama model [{default_model}]: ', default_model)
    host = base_url(os.getenv('OLLAMA_HOST') or 'http://ollama:11434')
    cached = cached_models(host)
    if model not in cached and model + ':latest' not in cached:
        print('Downloading the selected model. The first download can take several minutes...')
        pulled = request_json(host + '/api/pull', {'model': model, 'stream': False}, timeout=3600)
        if pulled.get('status') != 'success':
            raise ValueError('Ollama did not confirm that the model download completed.')
    print('Generating the response...')
    payload = {'model': model, 'messages': messages, 'stream': False}
    if solver:
        payload['options'] = {'temperature': 0}
    reply = request_json(host + '/api/chat', payload)
    if reply.get('done') is not True or reply.get('done_reason') != 'stop':
        raise ValueError('Ollama did not finish the response. No output was saved.')
    return reply.get('message')


def api_reply(messages):
    base = base_url(setting('MODEL_BASE_URL', 'API base URL (including /v1 if required): '))
    model = setting('MODEL_NAME', 'API model ID: ')
    key = os.getenv('MODEL_API_KEY', '')
    if not key and sys.stdin.isatty():
        key = getpass.getpass('API key (hidden; press Enter if unused): ')
    url = base if base.endswith('/chat/completions') else base + '/chat/completions'
    print('Sending the input to the selected API...')
    reply = request_json(url, {'model': model, 'messages': messages, 'stream': False}, key=key)
    choices = reply.get('choices')
    if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
        raise ValueError('The API returned no completion.')
    if choices[0].get('finish_reason') != 'stop':
        raise ValueError('The API did not finish the response. No output was saved.')
    return choices[0].get('message')


def save_output(text, filename):
    filename.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=filename.parent, prefix='.ortopia-', delete=False) as tmp:
        staged = Path(tmp.name)
    try:
        staged.write_text(text.rstrip() + '\n', encoding='utf-8')
        number = 1
        while True:
            target = filename if number == 1 else filename.with_stem(f'{filename.stem}-{number}')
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


def read_input(filename):
    path = Path(filename)
    if not path.is_file():
        raise ValueError(f'Save {filename} as UTF-8 next to compose.yaml.')
    content = path.read_bytes().decode('utf-8-sig')
    if not content.strip():
        raise ValueError(f'{filename} is empty.')
    return content


def solver_source(response):
    source = response.strip()
    fences = list(re.finditer(r'(?m)^[ \t]*`{3}([^\n]*)$', source))
    if fences:
        if (len(fences) != 2 or fences[0][1].strip().lower() not in ('', 'python', 'python3', 'py')
                or fences[1][1].strip()):
            raise ValueError('Expected a single Python code block. No solver was saved.')
        source = source[fences[0].end():fences[1].start()].strip('\r\n')
    try:
        tree = ast.parse(source, filename='solver.py')
        # Compilation also catches errors such as a return outside a function.
        # Neither step imports nor executes the submitted program.
        compile(tree, 'solver.py', 'exec', dont_inherit=True)
    except (SyntaxError, ValueError, RecursionError) as exc:
        raise ValueError('The response was not valid Python source. No solver was saved.') from exc
    if all(isinstance(stmt, ast.Pass) or (isinstance(stmt, ast.Expr) and
           isinstance(stmt.value, (ast.Constant, ast.Name))) for stmt in tree.body):
        raise ValueError('The response contained no solver code.')
    if any(isinstance(stmt, ast.FunctionDef) and stmt.name == 'solve'
           and len(stmt.args.posonlyargs + stmt.args.args) == 1 for stmt in tree.body):
        declarations = (ast.Import, ast.ImportFrom, ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)
        kept = []
        omitted_names = set()
        for stmt in tree.body:
            if isinstance(stmt, declarations):
                kept.append(stmt)
                if isinstance(stmt, ast.ImportFrom) and stmt.module == 'sys':
                    omitted_names.update(a.asname or a.name for a in stmt.names
                                         if a.name in ('argv', 'stdin', 'stdout', 'stderr'))
                continue
            # Discard the model's command-line driver and assignments derived
            # from it. Keep the solver's setup, including computed constants.
            nodes = list(ast.walk(stmt))
            cli = any(
                (isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)
                 and (n.id == '__name__' or n.id in omitted_names))
                or (isinstance(n, ast.Attribute) and n.attr in ('argv', 'stdin', 'stdout', 'stderr'))
                or (isinstance(n, ast.Call) and (
                    (isinstance(n.func, ast.Name) and n.func.id in ('main','solve','open','input','print','exit','quit'))
                    or (isinstance(n.func, ast.Attribute) and n.func.attr in (
                        'open','read_text','read_bytes','parse_args','parse_known_args','exit'))))
                for n in nodes)
            if cli:
                omitted_names.update(n.id for n in nodes if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store))
            else:
                kept.append(stmt)
        module = ast.Module(body=kept, type_ignores=[])
        solve = next(node for node in reversed(kept) if isinstance(node, ast.FunctionDef) and node.name == 'solve')
        argument = (solve.args.posonlyargs + solve.args.args)[0].arg
        # Some generators explicitly decode their argument before using it.
        # Give those functions the original UTF-8 JSON text.
        body = [node for node in solve.body if not isinstance(node, ast.Expr) or not isinstance(node.value, ast.Constant)]
        first_value = getattr(body[0], 'value', None) if body else None
        reads_text = (isinstance(first_value, ast.Call) and ast.unparse(first_value.func) == 'json.loads'
                      and bool(first_value.args) and isinstance(first_value.args[0], ast.Name)
                      and first_value.args[0].id == argument)
        driver = SOLVER_DRIVER.replace('solve(json.load(source))', 'solve(source.read())') if reads_text else SOLVER_DRIVER
        return ast.unparse(module) + '\n\n\n' + driver
    return source


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--api', action='store_true', help='use a chat completions API instead of local Ollama')
    parser.add_argument('--solver', action='store_true', help='generate solvers/solver.py from problem.txt and instance.json')
    args = parser.parse_args()
    if args.solver:
        problem = read_input('problem.txt')
        instance = read_input('instance.json')
        try:
            json.loads(instance)
        except json.JSONDecodeError as exc:
            raise ValueError(f'instance.json is invalid JSON at line {exc.lineno}, column {exc.colno}.') from exc
        prompt = 'problem.txt\n' + problem + '\n\ninstance.json\n' + instance
        instructions = SOLVER_INSTRUCTIONS
    else:
        prompt = read_input('statement.txt')
        instructions = INSTRUCTIONS
    messages = [{'role': 'system', 'content': instructions}, {'role': 'user', 'content': prompt}]
    message = api_reply(messages) if args.api else local_reply(messages, solver=args.solver)
    if not isinstance(message, dict) or message.get('refusal') or message.get('tool_calls'):
        raise ValueError('The model did not return a usable response.')
    text = message.get('content')
    if not isinstance(text, str) or not text.strip():
        raise ValueError('The model returned no text.')
    if args.solver:
        print('Saved', save_output(solver_source(text), Path('solvers/solver.py')).as_posix())
    else:
        print('Saved', save_output(text, Path('formulation.md')))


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
