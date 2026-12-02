import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Dynamic-Less-Than-Truckload-Freight-Dispatch_TS_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: b0d566c3b81880d52826ad3d2edfd454ad6fd6ddc5519ff08bf143cd0e13f253
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  classA : Nat
  classB : Nat
  capacity : Nat
  deriving Repr

end Contract

-- P0460
-- Source: L29
-- Scope: One arc-time capacity row for exactly two contributing destination-deadline classes. Remaining classes contribute zero; shipments are nonnegative integers.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.classA + x.classB ≤ x.capacity

def pass : Input :=
  { classA := 2, classB := 4, capacity := 6 }

def fail : Input :=
  { classA := 2, classB := 4, capacity := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0460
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
  hasMargin (x.classA + x.classB) (x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0460

#print axioms Audit.P0460.checked
