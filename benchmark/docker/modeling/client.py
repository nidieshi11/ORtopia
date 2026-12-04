"""Single-response modeling client. Only reads the UTF-8 frames provided on stdin."""
import hashlib
import json
import sys
from pathlib import Path

def send(data):
    print(json.dumps(data, ensure_ascii=False), flush=True)

def recv():
    line = sys.stdin.buffer.readline(2_000_001)
    if not line or len(line) > 2_000_000:
        raise ValueError("Invalid frame size")
    return json.loads(line)

def main():
    setup = recv()
    statement = setup["statement"]
    digest = hashlib.sha256(statement.encode()).hexdigest()
    if digest != setup["prompt_input_hash"]:
        raise ValueError("Problem statement changed during delivery")
    messages = [{"role":"system","content":setup["instructions"]},{"role":"user","content":statement}]
    if setup.get("diagnostic"):
        messages.extend([{"role":"assistant","content":setup["previous"]},
                         {"role":"user","content":"Revise your previous response. Public intake diagnostic: "+setup["diagnostic"]}])
    send({"messages":messages})
    response = recv()
    if not isinstance(response.get("answer"),str):
        raise ValueError("Provider did not return model text")
    content=response["answer"]
    out=Path(sys.argv[1])
    out.mkdir(mode=0o700, parents=True, exist_ok=True)
    (out/"response.txt").write_bytes(content.encode("utf8"))
    send({"sha256":hashlib.sha256(content.encode()).hexdigest(),"content":content})

if __name__=="__main__":
    main()
