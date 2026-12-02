import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Retail-Assortment-With-Overlapping-Product-Groups_POM%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 421b4522c96a0645e63823402c59d66012458a88a01da9fcd3b3089069e913ef
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  cost : Int
  weightNum : Int
  coefficient : Int
  zNum : Int
  denom : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L36
-- Scope: Normalization (6a) with a single nest and one segment, positive integer c and nonnegative integer d. Both scaled continuous variables use a shared positive integer denominator.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.cost ∧
  0 ≤ x.weightNum ∧
  0 ≤ x.coefficient ∧
  0 ≤ x.zNum ∧
  0 < x.denom

def row (x : Input) : Prop :=
  x.cost * x.weightNum + x.coefficient * x.zNum = x.denom

def pass : Input := { cost := 2, weightNum := 1, coefficient := 1, zNum := 1, denom := 3 }
def fail : Input := { cost := 2, weightNum := 1, coefficient := 1, zNum := 0, denom := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0095
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.cost * x.weightNum + x.coefficient * x.zNum) (x.denom)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0095

#print axioms Audit.P0095.checked
