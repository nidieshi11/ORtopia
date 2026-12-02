import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Bayesian-Dynamic-Pricing-With-Unknown-Market-Response_OR%EF%BC%88UTD-24%EF%BC%89_2010/lean/Standard.lean
   Normalized LaTeX SHA-256: fc5564a5548fa3c1990cdb7f5b1b50b2d3b9319afa6c9c29443075394ab89802
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  initial : Int
  purchases : Int
  remaining : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L44
-- Scope: Remaining inventory at or before stockout with unit purchases, in integer stock units. The count includes purchases up through the current time.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.purchases ∧ x.purchases ≤ x.initial ∧ 0 ≤ x.remaining

def row (x : Input) : Prop :=
  x.remaining = x.initial - x.purchases

def pass : Input := { initial := 7, purchases := 3, remaining := 4 }
def fail : Input := { initial := 7, purchases := 3, remaining := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0491
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.remaining) (x.initial - x.purchases)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0491

#print axioms Audit.P0491.checked
