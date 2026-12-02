import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Station-Feeder-Ridesharing-With-Service-Preferences_TRE_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: b165cf619f6463c36dfb97a47cfca4d5d789d62b711a5a42963114b922f2eea9
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  partyA : Nat
  partyB : Nat
  assignedA : Nat
  assignedB : Nat
  load : Nat
  capacity : Nat
  deriving Repr

end Contract

-- P0081
-- Source: L49
-- Scope: Load definition and vehicle capacity for two request groups assigned to a given feeder vehicle. b flags take their route-consistent binary values and passenger counts are positive.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.assignedA ≤ 1 ∧ x.assignedB ≤ 1 ∧ 0 < x.partyA ∧ 0 < x.partyB

def row (x : Input) : Prop :=
  x.load = x.partyA * x.assignedA + x.partyB * x.assignedB ∧ x.load ≤ x.capacity

def pass : Input :=
  { partyA := 3, partyB := 2, assignedA := 1, assignedB := 1, load := 5, capacity := 5 }

def fail : Input :=
  { partyA := 3, partyB := 2, assignedA := 1, assignedB := 1, load := 5, capacity := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0081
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
def reformulated (x : Contract.Input) : Prop :=
  (balanced (x.load) (x.partyA * x.assignedA + x.partyB * x.assignedB)) ∧ (hasMargin (x.load) (x.capacity))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0081

#print axioms Audit.P0081.checked
