import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Courier-Drone-Relay-Delivery_TRB_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 93e5c35293c47f1219ea9fa6c5d65b0ec2f86e793acfa56f06ec41b8549b3c9e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  pickA : Nat
  pickB : Nat
  dropA : Nat
  dropB : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One order has two pickup arcs and two delivery arcs. Match the two selected-arc counts and impose the preceding at-most-one pickup row.
-- Source: L31
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.pickA ≤ 1 ∧ v.pickB ≤ 1 ∧ v.dropA ≤ 1 ∧ v.dropB ≤ 1

def row (v : Input) : Prop :=
  v.pickA + v.pickB ≤ 1 ∧ v.pickA + v.pickB = v.dropA + v.dropB

def pass : Input := ⟨1, 0, 0, 1⟩
def fail : Input := ⟨1, 0, 0, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The order is either rejected on both legs or picked up and delivered exactly once. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.pickA + v.pickB = 0 ∧ v.dropA + v.dropB = 0) ∨ (v.pickA + v.pickB = 1 ∧ v.dropA + v.dropB = 1)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0010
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
  (hasMargin (v.pickA + v.pickB) (1)) ∧ (balanced (v.pickA + v.pickB) (v.dropA + v.dropB))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0010

#print axioms Audit.P0010.checked
