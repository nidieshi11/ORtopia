import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Supply-Contract-Pricing-And-Financial-Hedging_OR%EF%BC%88UTD-24%EF%BC%89_2009/lean/Standard.lean
   Normalized LaTeX SHA-256: 09c462d8720cd851b29382c69152d5a481acc564fd266147bab1773d1cf80b86
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  price : Int
  forecast : Int
  markup : Int
  xi : Int
  budget : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L20
-- Scope: Budget (13) in a deterministic procurement scenario, with constant integer market forecast, wholesale price, lambda, xi and budget. Multiply by positive 2*xi to clear the denominator of the positive part.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.price ∧
  0 ≤ x.forecast ∧
  0 ≤ x.markup ∧
  0 < x.xi ∧
  0 ≤ x.budget

def row (x : Input) : Prop :=
  x.price * max (x.forecast - x.price * (1+x.markup)) 0 ≤ 2 * x.xi * x.budget

def pass : Input := { price := 2, forecast := 8, markup := 1, xi := 1, budget := 4 }
def fail : Input := { price := 2, forecast := 8, markup := 1, xi := 1, budget := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0455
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
  hasMargin (x.price * max (x.forecast - x.price * (1+x.markup)) 0) (2 * x.xi * x.budget)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0455

#print axioms Audit.P0455.checked
