"""Run a generated solver offline, save its JSON result, or score the public sample."""

import argparse
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import tempfile


MAX_OUTPUT = 4 * 1024 * 1024
HERE = Path(__file__).resolve().parent


def latest(directory, stem, suffix):
    names = re.compile(re.escape(stem) + r"(?:-([1-9][0-9]*))?" + re.escape(suffix))
    candidates = []
    for path in directory.glob(stem + "*" + suffix):
        match = names.fullmatch(path.name)
        if match and not path.is_symlink() and path.is_file():
            candidates.append((int(match[1] or 1), path))
    if not candidates:
        raise ValueError(f"No {stem}{suffix} found. Complete the previous step first.")
    return max(candidates)[1]


def read_result(stream):
    raw = stream.read(MAX_OUTPUT + 1)
    if not raw.strip():
        raise ValueError("No solver output. Check the solver's error message before retrying.")
    if len(raw) > MAX_OUTPUT:
        raise ValueError("Solver output exceeds 4 MiB.")
    doc = json.loads(raw)
    if not isinstance(doc, dict) or doc.get("solution") is None:
        raise ValueError("Expected a JSON object with a non-null solution.")
    value = doc.get("objective")
    if type(value) not in (int, float) or (isinstance(value, float) and not math.isfinite(value)):
        raise ValueError("The objective must be a finite JSON number.")
    result = {"solution": doc["solution"], "objective": value}
    json.dumps(result, allow_nan=False)
    return result


def execute():
    solver = latest(Path("/programs"), "solver", ".py")
    with tempfile.TemporaryFile() as output, tempfile.TemporaryFile() as errors:
        with subprocess.Popen(
            [sys.executable, "-IB", str(solver), "/input/instance.json"],
            cwd="/tmp", stdin=subprocess.DEVNULL, stdout=output, stderr=errors,
            start_new_session=True,
        ) as proc:
            try:
                code = proc.wait(timeout=120)
            finally:
                try:
                    os.killpg(proc.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
        if code:
            errors.seek(0)
            detail = errors.read(2000).decode("utf-8", errors="replace").strip()
            raise ValueError(f"{solver.name} exited with code {code}. {detail}")
        output.seek(0)
        result = read_result(output)
        # ASCII JSON also passes through Windows PowerShell 5's native pipeline.
        print(json.dumps(result, ensure_ascii=True, allow_nan=False))


def load_tool(path):
    spec = importlib.util.spec_from_file_location(path.stem, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def save():
    result = read_result(sys.stdin.buffer)
    formatted = json.dumps(result, indent=2, ensure_ascii=False, allow_nan=False)
    client = load_tool(HERE / "model.py")
    path = client.save_output(formatted, Path("result.json"))
    print(f"Saved {path}")
    print(formatted)


def check_sample():
    evaluator = load_tool(HERE / "sample" / "evaluate.py")
    _, reference = evaluator.load_case()
    digest = hashlib.sha256(Path("instance.json").read_bytes()).hexdigest()
    if digest != reference["instance_sha256"]:
        raise ValueError("This checker is for the bundled P0012 instance. Use the matching checker for your instance.")
    path = latest(Path.cwd(), "result", ".json")
    with path.open("rb") as stream:
        result = read_result(stream)
    try:
        score = evaluator.validate({"problem": "P0012", "instance_sha256": digest, "operations": result["solution"]})
    except (ValueError, KeyError, TypeError) as exc:
        score = {"feasible": False, "quality_pass": False, "reason": str(exc)}
    evaluator.emit({**score, "reported_objective": result["objective"], "result_file": path.name})
    return 0 if score["quality_pass"] else 1


if __name__ == "__main__":
    actions = {"execute": execute, "save": save, "check-sample": check_sample}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=actions)
    try:
        sys.exit(actions[parser.parse_args().action]())
    except (ValueError, OSError, subprocess.TimeoutExpired, RecursionError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(2)
