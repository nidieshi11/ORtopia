import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Demand-Responsive-Transit-Routing_TRD_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: ce6311ebc2b48a92780a43dfc386b57934575931e21f54838e630a4162418015
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  selectedA : Nat
  selectedB : Nat
  sizeA : Nat
  sizeB : Nat
  capacity : Nat
  deriving Repr

end Contract

-- P0152
-- Source: L29
-- Scope: Capacity constraint (11) for one vehicle, one noninitial trip and two passenger requests. Binary request flags and integral passenger counts.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.selectedA ≤ 1 ∧ x.selectedB ≤ 1 ∧ 0 < x.sizeA ∧ 0 < x.sizeB

def row (x : Input) : Prop :=
  x.selectedA * x.sizeA + x.selectedB * x.sizeB ≤ x.capacity

def pass : Input :=
  { selectedA := 1, selectedB := 1, sizeA := 3, sizeB := 2, capacity := 5 }

def fail : Input :=
  { selectedA := 1, selectedB := 1, sizeA := 3, sizeB := 2, capacity := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0152
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.selectedA * x.sizeA + x.selectedB * x.sizeB) (x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0152

#print axioms Audit.P0152.checked
