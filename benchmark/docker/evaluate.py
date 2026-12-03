"""Offline ORtopia evaluator for one public example: P0012/small/I001."""
from pathlib import Path
from decimal import Decimal as D
import argparse
import hashlib
import itertools
from functools import lru_cache
import json
import sys

DATA = Path(__file__).resolve().parent / "data"
STAGES = ("OR", "PACU")
def read(path):
    return json.loads(Path(path).read_bytes(), parse_float=D)
def emit(value):
    print(json.dumps(value, indent=2, ensure_ascii=False, default=str))
@lru_cache(maxsize=1)
def load_case():
    path = DATA / "instance.json"
    data, ref = read(path), read(DATA / "reference.json")
    h = hashlib.sha256(path.read_bytes()).hexdigest()
    if h != ref["instance_sha256"] or data["fixed_capacities"] != {"OR": 1, "PACU": 1}:
        raise ValueError("unexpected instance")
    return data, ref
def validate(doc):
    d, ref = load_case()
    if doc.get("problem") != "P0012" or doc.get("instance_sha256") != ref["instance_sha256"]:
        raise ValueError("problem or instance SHA-256 mismatch")
    patients = {p["id"]:p["duration_slots"] for p in d["patients"]}
    K, T = (d["planning_horizon"][k] for k in ("K","T"))
    intervals = {s:[] for s in STAGES}
    seen = {}
    if not isinstance(doc.get("operations"),list): raise ValueError("expected operations list")
    for op in doc["operations"]:
        p,s,r,t = (op[k] for k in ("patient_id","stage","room_id","start_slot"))
        if p not in patients or s not in STAGES or r != s+"_1" or type(t) is not int or (p,s) in seen:
            raise ValueError("invalid patient, stage, room, start slot or repeated operation")
        end = t+patients[p][s]
        if not 0 <= t < end <= K: raise ValueError("operation outside horizon")
        seen[p,s] = (t,end)
        intervals[s].append((t,end))
    for p in patients:
        if any((p,s) not in seen for s in STAGES): raise ValueError("missing operation")
        if seen[p,"OR"][1] != seen[p,"PACU"][0]: raise ValueError("no-wait transfer violated")
    cost = d["cost_parameters"]
    objective = D(0)
    for s, runs in intervals.items():
        runs.sort()
        if any(b>c for (_,b),(c,_) in zip(runs,runs[1:])): raise ValueError("room double-booked")
        objective += cost["amortized_capacity_cost_per_unit_per_day"][s]
        objective += max(0,runs[-1][1]-T)*cost["overtime_cost_per_slot"][s]
    reference = ref["objective"]
    loss = max(D(0),objective-reference)
    gap = (loss/abs(reference)).normalize() if reference else None
    return dict(problem="P0012",instance="small/I001",feasible=True,objective=objective,
                reference=reference,relative_gap=gap,quality_pass=loss==0 or (gap is not None and gap<D(".01")))
def solve():
    """Search all integer OR starts for this tiny instance. Never read the reference objective to choose a schedule."""
    d, ref = load_case()
    pats = d["patients"]
    K,T=(d["planning_horizon"][k] for k in ("K","T"))
    durations = [p["duration_slots"] for p in pats]
    best = None
    for starts in itertools.product(*(range(K-sum(dur.values())+1) for dur in durations)):
        schedule={s:[] for s in STAGES}
        for t,dur in zip(starts,durations):
            end=t+dur["OR"]; schedule["OR"].append((t,end)); schedule["PACU"].append((end,end+dur["PACU"]))
        if any(any(x[0]<y[1] and y[0]<x[1] for x,y in itertools.combinations(seq,2)) for seq in schedule.values()):continue
        # Fixed capacity cost is constant across candidates.
        cost=sum(max(0,max(b for a,b in seq)-T)*d["cost_parameters"]["overtime_cost_per_slot"][s] for s,seq in schedule.items())
        if best is None or cost<best[0]:best=cost,schedule
    if best is None:raise ValueError("no feasible schedule")
    return dict(problem="P0012",instance_sha256=ref["instance_sha256"],operations=[
        dict(patient_id=p["id"],stage=s,room_id=s+"_1",start_slot=best[1][s][i][0])
        for i,p in enumerate(pats) for s in STAGES])
def modeling():
    """Exhaustively compare projected feasible start tuples and their costs on the single example."""
    d, _ = load_case()
    pats=d["patients"]; K=d["planning_horizon"]["K"]; T=d["planning_horizon"]["T"]
    durations=[(p["duration_slots"]["OR"],p["duration_slots"]["PACU"]) for p in pats]
    # Explicit form: enumerate OR and PACU starts independently for each patient, retaining equality.
    pairs=[[(o,r) for o in range(K-a+1) for r in range(K-b+1) if r==o+a] for a,b in durations]
    explicit={}
    costs=d["cost_parameters"]
    for chosen in itertools.product(*pairs):
        occupied={s:[] for s in STAGES}; ends={s:0 for s in STAGES}
        for (o,r),(a,b) in zip(chosen,durations):
            for stage,start,length in [("OR",o,a),("PACU",r,b)]:
                occupied[stage].extend(range(start,start+length));ends[stage]=max(ends[stage],start+length)
        if any(len(v)!=len(set(v)) for v in occupied.values()):continue
        explicit[tuple(o for o,r in chosen)] = sum(costs["amortized_capacity_cost_per_unit_per_day"][s]+
            max(0,ends[s]-T)*costs["overtime_cost_per_slot"][s] for s in STAGES)
    # Reduced form: a candidate contains OR starts only. Reconstruct the no-wait PACU starts.
    # Use the independent schedule checker to test feasibility and compute cost.
    _,ref=load_case(); reduced={}
    for starts in itertools.product(*(range(K-a-b+1) for a,b in durations)):
        operations=[dict(patient_id=p["id"],stage=s,room_id=s+"_1",start_slot=t+offset)
                    for p,t,(a,b) in zip(pats,starts,durations) for s,offset in [("OR",0),("PACU",a)]]
        try:result=validate(dict(problem="P0012",instance_sha256=ref["instance_sha256"],operations=operations))
        except ValueError:continue
        reduced[starts]=result["objective"]
    same=bool(explicit) and explicit==reduced
    return dict(problem="P0012",instance="small/I001",scope="this instance only",
                explicit_feasible_schedules=len(explicit),reduced_feasible_schedules=len(reduced),
                same_schedules_and_costs=same)
def main():
    p=argparse.ArgumentParser(description=__doc__); s=p.add_subparsers(dest="cmd")
    s.add_parser("demo",help="compare two formulations on this instance, solve it, and score the schedule")
    s.add_parser("solve",help="print a freshly solved P0012 decision document")
    s.add_parser("modeling",help="compare two scheduling formulations on the included instance")
    g=s.add_parser("grade",help="grade a P0012 JSON decision file; use - for standard input");g.add_argument("submission")
    args=p.parse_args()
    if args.cmd=="modeling":
        check=modeling();emit(check);return 0 if check["same_schedules_and_costs"] else 1
    if args.cmd=="solve":emit(solve());return 0
    if args.cmd=="grade":
        doc=json.load(sys.stdin) if args.submission=="-" else read(args.submission)
        result=validate(doc)
    else:
        result=validate(solve());check=modeling();emit(dict(version="1.0.0",modeling=check,solving=result));return 0 if result["quality_pass"] and check["same_schedules_and_costs"] else 1
    emit(result);return 0 if result["quality_pass"] else 1
if __name__=="__main__":
    try:sys.exit(main())
    except (ValueError,TypeError,KeyError,OSError,AttributeError) as e:
        emit(dict(accepted=False,error=str(e)));sys.exit(2)
