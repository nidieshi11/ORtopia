import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Distributed-Predictive-Control-And-Platoon-String-Stability_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: ac96e2635cb3dbf572c3ea023da80f24aeda09b643e0fa46fbf18aa0f7fe0dc1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stateTerm : Int
  inputTerm : Int
  nextState : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L18
-- Scope: One component of the linear predicted-state update (14c), with the evaluated state and input dot products given in common signed units. This row fixes the follower and the prediction step.
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.nextState = x.stateTerm + x.inputTerm

def pass : Input := { stateTerm := 12, inputTerm := -3, nextState := 9 }
def fail : Input := { stateTerm := 12, inputTerm := -3, nextState := 10 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0482
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.nextState) (x.stateTerm + x.inputTerm)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0482

#print axioms Audit.P0482.checked
