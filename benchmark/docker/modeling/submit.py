"""Send one notation-free problem statement through the ORtopia container client."""
import argparse
import getpass
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def send_frame(pipe, frame):
    pipe.write(json.dumps(frame, ensure_ascii=False).encode("utf-8") + b"\n")
    pipe.flush()


def read_frame(pipe):
    line = pipe.readline(2_000_001)
    if not line or len(line) > 2_000_000:
        raise ValueError("Missing or oversized container reply")
    return json.loads(line)


def request_model(messages, model, key):
    payload = json.dumps({
        "model": model, "messages": messages, "max_tokens": 24000,
        "thinking": {"type": "enabled"}, "reasoning_effort": "high", "stream": False,
    })
    request = Request(
        "https://api.deepseek.com/v1/chat/completions",
        data=payload.encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + key},
    )
    with urlopen(request, timeout=900) as response:
        choice = json.load(response)["choices"][0]
    if choice.get("finish_reason") != "stop":
        raise ValueError("Incomplete model response: " + str(choice.get("finish_reason")))
    answer = choice["message"]["content"]
    if not isinstance(answer, str) or not answer.strip():
        raise ValueError("The model returned no formulation")
    return answer


def submit(statement, instructions, command, model, key):
    messages = [{"role": "system", "content": instructions}, {"role": "user", "content": statement}]
    with subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE) as client:
        send_frame(client.stdin, {
            "instructions": instructions,
            "statement": statement,
            "prompt_input_hash": digest(statement),
        })
        if read_frame(client.stdout) != {"messages": messages}:
            raise ValueError("The container returned different messages")
        answer = request_model(messages, model, key)
        send_frame(client.stdin, {"answer": answer})
        receipt = read_frame(client.stdout)
        if client.wait(timeout=30) != 0 or receipt != {"content": answer, "sha256": digest(answer)}:
            raise ValueError("The container did not confirm the model response")
    fenced = re.fullmatch(r"\s*`{3}(?:json)?\s*(.*?)\s*`{3}\s*", answer, re.I | re.S)
    formulation = (fenced.group(1) if fenced else answer).strip()
    if not isinstance(json.loads(formulation), dict):
        raise ValueError("Expected one JSON object for the mathematical model")
    return formulation


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("statement", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("command", nargs=argparse.REMAINDER, help="docker exec -i ...")
    args = parser.parse_args()
    if not args.command:
        parser.error("Supply the docker exec command for the modeling client")
    statement = args.statement.read_bytes().decode("utf-8-sig")
    if not statement.strip():
        parser.error("The problem statement is empty")
    instructions = Path(__file__).with_name("prompt.txt").read_text(encoding="utf-8")
    model = os.environ.get("DEEPSEEK_MODEL") or "deepseek-flash"
    key = os.environ.get("DEEPSEEK_API_KEY") or getpass.getpass("DeepSeek API key: ")
    if not key:
        parser.error("Enter a DeepSeek API key")
    formulation = submit(statement, instructions, args.command, model, key)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.NamedTemporaryFile(dir=args.output.parent, delete=False)
    staged = Path(tmp.name)
    try:
        with tmp:
            tmp.write(formulation.encode("utf-8"))
        staged.replace(args.output)
    finally:
        staged.unlink(missing_ok=True)
    print(args.output.resolve())


if __name__ == "__main__":
    try:
        main()
    except HTTPError as error:
        sys.exit(f"DeepSeek returned HTTP {error.code}: {error.reason}")
    except (URLError, OSError, ValueError, KeyError, IndexError, subprocess.SubprocessError) as error:
        sys.exit(str(error))
