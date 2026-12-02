import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/10_emergency_response/Disaster-Relief-Warehouse-And-Inventory-Prepositioning_TRC_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: db0f9eb153a9a41a566a6747cd87af6ea83333acc8a935d86ed05fe078b50dcb
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  openSite : Int
  sizeA : Int
  amountA : Int
  sizeB : Int
  amountB : Int
  capacity : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L28
-- Scope: Warehouse opening and inventory capacity at one location and two relief item types. Quantity, unit sizes and capacity use integer values.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.openSite = 0 ∨ x.openSite = 1) ∧
  0 < x.sizeA ∧
  0 ≤ x.amountA ∧
  0 < x.sizeB ∧
  0 ≤ x.amountB ∧
  0 ≤ x.capacity

def row (x : Input) : Prop :=
  x.sizeA * x.amountA + x.sizeB * x.amountB ≤ x.capacity * x.openSite

def pass : Input := { openSite := 1, sizeA := 2, amountA := 3, sizeB := 1, amountB := 2, capacity := 8 }
def fail : Input := { openSite := 0, sizeA := 2, amountA := 3, sizeB := 1, amountB := 2, capacity := 8 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0464
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.sizeA * x.amountA + x.sizeB * x.amountB) (x.capacity * x.openSite)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0464

#print axioms Audit.P0464.checked
