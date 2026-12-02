import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Dynamic-Pricing-With-Gain-Seeking-Reference-Effects_OR%EF%BC%88UTD-24%EF%BC%89_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: 8dc8e2f7bba97071708083268ff0eff769b645cf9e341f36a3f2713c7c7a682c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  memory : Int
  den : Int
  reference : Int
  price : Int
  nextRef : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L12
-- Scope: Reference-price update for one period. Nonnegative prices share a fixed unit. The memory weight is a rational numerator over a positive denominator, with zero allowed and one excluded.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.den ∧ 0 ≤ x.memory ∧ x.memory < x.den ∧ 0 ≤ x.reference ∧ 0 ≤ x.price ∧ 0 ≤ x.nextRef

def row (x : Input) : Prop :=
  x.den * x.nextRef = x.memory * x.reference + (x.den - x.memory) * x.price

def pass : Input := { memory := 1, den := 4, reference := 8, price := 4, nextRef := 5 }
def fail : Input := { memory := 1, den := 4, reference := 8, price := 4, nextRef := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0499
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.den * x.nextRef) (x.memory * x.reference + (x.den - x.memory) * x.price)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0499

#print axioms Audit.P0499.checked
