"""Recheck a site's scoped reformulation certificates with Lean 4.8.0.

In a checkout of the public site run:
  python dataset/data/lean/check.py P0524
  python dataset/data/lean/check.py --all --jobs 4
"""
import argparse
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ALLOWED_AXIOMS = {"Classical.choice", "propext", "Quot.sound"}


def digest(path):
    return hashlib.sha256(path.read_bytes().replace(b"\r\n", b"\n")).hexdigest()


def verify(pid, entry, compiler):
    proof = HERE / (pid + ".lean")
    # English pages serve translated TeX; hashes bind the canonical model text.
    dataset = HERE.parent.parent
    if dataset.parent.name == "en":
        dataset = dataset.parent.parent / "dataset"
    model = (HERE / (pid + ".tex")) if entry.get("canonical") else (dataset / "assets" / pid / "mathematical_model.tex")
    if digest(proof) != entry["proofSHA256"] or digest(model) != entry["modelSHA256"]:
        raise ValueError(f"{pid}: source hash mismatch")
    content = proof.read_text(encoding="utf-8")
    names = entry["theorems"]
    # Query the declarations directly regardless of the diagnostics in the source.
    query = content + "\n" + "\n".join("#print axioms " + name for name in names)
    result = subprocess.run([compiler, "--stdin"], input=query, text=True, encoding="utf-8",
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=150)
    if result.returncode or re.search(r"\b(?:sorryAx|warning:.*sorry)\b", result.stdout):
        raise ValueError(f"{pid}: Lean rejected the proof\n{result.stdout}")
    for name in names:
        matches = re.findall(r"^'" + re.escape(name) + r"' (does not depend on any axioms|depends on axioms: \[([^\]]*)\])\s*$",result.stdout,re.M)
        if not matches:
            raise ValueError(f"{pid}: missing axiom report for {name}")
        for _, axioms in matches:
            used = {a.strip() for a in axioms.split(",") if a.strip()}
            if not used <= ALLOWED_AXIOMS:
                raise ValueError(f"{pid}: unexpected axioms in {name}: {sorted(used)}")
    return pid


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", help="Problem identifiers")
    parser.add_argument("--all", action="store_true")
    parser.add_argument("--lean", default=os.environ.get("LEAN_BIN", "lean"))
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    data = json.loads((HERE / "checks.json").read_bytes())
    records = data["problems"]
    ids = sorted(records) if args.all else args.ids
    if not ids or args.jobs < 1 or any(i not in records for i in ids):
        parser.error("Provide valid problem IDs or --all, and positive --jobs.")
    version = subprocess.check_output([args.lean, "--version"], text=True)
    if f"version {data['leanVersion']}," not in version:
        parser.error("Use Lean " + data["leanVersion"])
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        futures = [pool.submit(verify, pid, records[pid], args.lean) for pid in ids]
        for f in concurrent.futures.as_completed(futures):
            print(f.result(), "OK", flush=True)
    print(f"{len(ids)} certificates checked")


if __name__ == "__main__":
    main()

