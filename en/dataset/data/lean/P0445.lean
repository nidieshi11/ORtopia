import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Deadline-Constrained-Dynamic-Inventory-Pricing_MS%EF%BC%88UTD-24%EF%BC%89_1994/lean/Standard.lean
   Normalized LaTeX SHA-256: 7250b13232c60e511e09f3a36e3df0ceb2dd78af6f86a7da19aacd35528ab900
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  salesFirst : Nat
  salesSecond : Nat
  inventory : Nat
  deriving Repr

end Contract

-- P0445
-- Source: L14
-- Scope: Pathwise inventory bound at a fixed horizon. Sales on one counting-process path are aggregated over two disjoint consecutive intervals up to t. No probability law is represented by this local bound.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.salesFirst + x.salesSecond ≤ x.inventory

def pass : Input :=
  { salesFirst := 2, salesSecond := 1, inventory := 3 }

def fail : Input :=
  { salesFirst := 2, salesSecond := 2, inventory := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0445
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
  hasMargin (x.salesFirst + x.salesSecond) (x.inventory)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0445

#print axioms Audit.P0445.checked
