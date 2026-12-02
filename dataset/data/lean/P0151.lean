import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Train-Platoon-And-Fleet-Scheduling_TRB_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 31aa6a062620cb16126f55159138ae6594de107b779543e89d1e3170de377442
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  startSlot : Nat
  duration : Nat
  nextSlot : Nat
  horizon : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: A train's consecutive segment start times and horizon, in integer slots indexed from 1. Add the chosen segment duration without exceeding the horizon.
-- Source: L15
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.startSlot ∧ 0 < v.nextSlot ∧ v.startSlot ≤ v.horizon ∧ v.nextSlot ≤ v.horizon

def row (v : Input) : Prop :=
  v.nextSlot = v.startSlot + v.duration ∧ v.startSlot + v.duration ≤ v.horizon

def pass : Input := ⟨3, 4, 7, 8⟩
def fail : Input := ⟨3, 4, 8, 8⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Measure duration as the difference of the two start slots, explicitly ruling out backwards travel. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.startSlot ≤ v.nextSlot ∧ v.nextSlot - v.startSlot = v.duration) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0151
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (balanced (v.nextSlot) (v.startSlot + v.duration)) ∧ (hasMargin (v.startSlot + v.duration) (v.horizon))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0151

#print axioms Audit.P0151.checked
