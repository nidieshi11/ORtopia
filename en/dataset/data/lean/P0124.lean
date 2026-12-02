import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Scheduling-And-Charger-Planning_TRC_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 86e8c8cd7784e434f0e27a3430f2ca843bc29414e32cc8875dee095fa932dd1b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  departures : Nat
  returns : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One vehicle type at one depot. Number of selected bus departures at s_c equals returns at f_c across all trips.
-- Source: L43
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.departures = v.returns

def pass : Input := ⟨2, 2⟩
def fail : Input := ⟨2, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. An aggregate mismatch is absent in both directions. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.departures ≤ v.returns ∧ v.returns ≤ v.departures) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0124
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.departures) (v.returns)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0124

#print axioms Audit.P0124.checked
