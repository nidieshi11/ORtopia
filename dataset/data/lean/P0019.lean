import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Real-Time-Ride-Sharing-Matching_StochSys_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: a7fc6d61aaa7afb6633d07fd8f9601ee6561061a59f9667fc998da60aa2d39eb
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  initial : Nat
  arrivals : Nat
  abandonments : Nat
  completedMatches : Nat
  remaining : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One driver type at a fixed time and sample path. Natural counts aggregate arrivals, abandonments and completed matches over all passenger types.
-- Source: L24
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.remaining + v.abandonments + v.completedMatches = v.initial + v.arrivals

def pass : Input := ⟨2, 3, 1, 3, 1⟩
def fail : Input := ⟨2, 3, 1, 3, 2⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Recover aggregate completed matches by subtracting abandonments and the remaining pool, with explicit nonnegative balance. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.abandonments + v.remaining ≤ v.initial + v.arrivals ∧ v.completedMatches = v.initial + v.arrivals - v.abandonments - v.remaining) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0019
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.remaining + v.abandonments + v.completedMatches) (v.initial + v.arrivals)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0019

#print axioms Audit.P0019.checked
