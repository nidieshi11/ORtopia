import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Full-And-Short-Route-Rail-Timetabling_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 5316e73dc63f79ca90e89e155f9e0cbc6d21f35f458340dfc4725859dda5c104
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  outbound : Nat
  inbound : Nat
  turnbacks : Nat
  trainsets : Nat
  fleet : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Fleet count in the two directions, accounting for the number of selected turnback links and the fleet limit. Unit is one trainset.
-- Source: L21
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.turnbacks ≤ v.outbound + v.inbound

def row (v : Input) : Prop :=
  v.trainsets + v.turnbacks = v.outbound + v.inbound ∧ v.trainsets ≤ v.fleet

def pass : Input := ⟨4, 5, 3, 6, 6⟩
def fail : Input := ⟨4, 5, 3, 6, 5⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. A chosen turnback saves exactly one trainset. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.trainsets = v.outbound + v.inbound - v.turnbacks ∧ v.outbound + v.inbound ≤ v.fleet + v.turnbacks) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0158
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
  (balanced (v.trainsets + v.turnbacks) (v.outbound + v.inbound)) ∧ (hasMargin (v.trainsets) (v.fleet))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0158

#print axioms Audit.P0158.checked
