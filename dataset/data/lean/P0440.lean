import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Trade-Credit-And-Inventory-Financing_MS%EF%BC%88UTD-24%EF%BC%89_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: 77260612ac31db62bb6bdbb70c88be04ebb5a36646e49f337eafd335e60c1ed2
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  unitCost : Int
  cashPrice : Int
  tradePrice : Int
  denom : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L14
-- Scope: Unit contract price ordering, with cost, cash price and trade price represented as nonnegative rational numerators over a common positive denominator. Retail price is normalized to one.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.unitCost ∧
  0 ≤ x.cashPrice ∧
  0 ≤ x.tradePrice ∧
  0 < x.denom

def row (x : Input) : Prop :=
  x.unitCost ≤ x.cashPrice ∧ x.cashPrice ≤ x.tradePrice ∧ x.tradePrice ≤ x.denom

def pass : Input := { unitCost := 2, cashPrice := 3, tradePrice := 5, denom := 5 }
def fail : Input := { unitCost := 2, cashPrice := 5, tradePrice := 3, denom := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0440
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
  (hasMargin (x.unitCost) (x.cashPrice)) ∧ ((hasMargin (x.cashPrice) (x.tradePrice)) ∧ (hasMargin (x.tradePrice) (x.denom)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0440

#print axioms Audit.P0440.checked
