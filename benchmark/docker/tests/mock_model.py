"""Serve deterministic responses for the Docker modeling quickstart smoke test."""

import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path


def solver_reply(prompt):
    description, instance = prompt.split("\n\ninstance.json\n", 1)
    assert description.strip() == "problem.txt\nMinimize c*x for integer x >= d, where c > 0 and d is a positive integer.", "Changed solver statement"
    assert json.loads(instance) == {"d": 5, "c": 3}, "Changed solver instance"
    return """```python
import json
import sys

with open(sys.argv[1], encoding="utf-8") as file:
    instance = json.load(file)
x = instance["d"]
print(json.dumps({"solution": {"x": x}, "objective": instance["c"] * x}))
```"""


class ModelFixture(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != "/api/tags":
            self.send_error(404)
            return
        self.send_json({"models": []})

    def do_POST(self):
        try:
            data = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            result = self.reply(data)
        except (AssertionError, KeyError, ValueError) as exc:
            self.send_error(400, str(exc))
            return
        self.send_json(result)

    def send_json(self, result):
        body = json.dumps(result, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def reply(self, data):
        if self.path == "/api/pull":
            assert data.get("model", data.get("name")) == "fixture", "Unexpected model to pull"
            assert data["stream"] is False, "Expected non-streaming pull"
            self.server.pulled = True
            return {"status": "success"}

        assert data["model"] == "fixture", "Unexpected model"
        system, statement = data["messages"]
        assert system["role"] == "system" and system["content"].strip(), "Missing modeling instructions"
        assert statement["role"] == "user", "Missing user message"
        prompt = statement["content"]
        generating_solver = prompt.startswith("problem.txt\n")
        if generating_solver:
            assert "Python" in system["content"] and "objective" in system["content"], "Missing solver contract"
            content = solver_reply(prompt)
        else:
            assert prompt.rstrip("\n") == "用最少的工时满足需求。", "Changed problem statement"
            content = "API 数学模型" if self.path == "/v1/chat/completions" else "Ollama 数学模型"
        if self.path == "/v1/chat/completions":
            assert self.headers.get("Authorization") == "Bearer fixture", "Missing test credential"
            return {"choices": [{"message": {"role": "assistant", "content": content}, "finish_reason": "stop"}]}
        assert self.path == "/api/chat", "Unexpected endpoint"
        assert self.server.pulled, "Expected to pull the local model before requesting a formulation"
        assert data["stream"] is False, "Expected non-streaming chat"
        return {"message": {"role": "assistant", "content": content}, "done": True, "done_reason": "stop"}


if __name__ == "__main__":
    server = HTTPServer(("0.0.0.0", 8000), ModelFixture)
    server.pulled = False
    Path("/tmp/ready").touch()
    server.serve_forever()
