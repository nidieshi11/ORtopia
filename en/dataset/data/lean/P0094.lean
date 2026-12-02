import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Multitrip-Collection-With-Depot-Unloading-Queues_TRE_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 2fd11ef75a132473c3cff6dcebab57e4c1a32cb397d3f05015e6d4777a6f1795
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  quantityA : Nat
  quantityB : Nat
  timePerUnit : Nat
  slotStart : Nat
  slotEnd : Nat
  deriving Repr

end Contract

-- P0094
-- Source: L33
-- Scope: Unloading duration for a two-customer trip. Nonnegative integral quantities, time per unit and endpoints of the reserved contiguous block of slots.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.slotStart < x.slotEnd ∧ 0 < x.timePerUnit

def row (x : Input) : Prop :=
  x.slotStart + x.timePerUnit * (x.quantityA + x.quantityB) ≤ x.slotEnd

def pass : Input :=
  { quantityA := 1, quantityB := 2, timePerUnit := 2, slotStart := 3, slotEnd := 9 }

def fail : Input :=
  { quantityA := 1, quantityB := 2, timePerUnit := 2, slotStart := 3, slotEnd := 8 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0094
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
  hasMargin (x.slotStart + x.timePerUnit * (x.quantityA + x.quantityB)) (x.slotEnd)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0094

#print axioms Audit.P0094.checked
