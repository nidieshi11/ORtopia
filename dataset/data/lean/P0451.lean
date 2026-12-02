import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Shared-Automated-Electric-Vehicle-Dispatch_TRE_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 7c68e47ef8ab0325d97c8ff2e8435257408383de19509add91657ffceb1e23da
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  age : Nat
  nextAge : Nat
  assigned : Nat
  interarrival : Nat
  deriving Repr

end Contract

-- P0451
-- Source: L55
-- Scope: Queue update with an existing request (chi=1) in one slot. Integral head age and interarrival time, binary assignment. Truncated natural subtraction is the positive part in equation (1) at line 55.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.assigned ≤ 1

def row (x : Input) : Prop :=
  x.nextAge = x.age + 1 - x.assigned * x.interarrival

def pass : Input :=
  { age := 2, nextAge := 0, assigned := 1, interarrival := 4 }

def fail : Input :=
  { age := 2, nextAge := 1, assigned := 1, interarrival := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0451
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.nextAge) (x.age + 1 - x.assigned * x.interarrival)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0451

#print axioms Audit.P0451.checked
