import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Single-Item-Dynamic-Pricing-With-Finite-Inventory_OR%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: bddd0122f39b47426715912f33abf07917c30d036302f6825948a42780454f17
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  price : Nat
  purchaseProbability : Nat
  denominator : Nat
  deriving Repr

end Contract

-- P0466
-- Source: L70
-- Scope: Price and purchase probability at one time under the admissible uniform valuation distribution on [0,1]. Both quantities use a common positive rational denominator.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.denominator ∧ x.price ≤ x.denominator ∧ x.purchaseProbability ≤ x.denominator

def row (x : Input) : Prop :=
  x.price + x.purchaseProbability = x.denominator

def pass : Input :=
  { price := 3, purchaseProbability := 2, denominator := 5 }

def fail : Input :=
  { price := 3, purchaseProbability := 3, denominator := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0466
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.price + x.purchaseProbability) (x.denominator)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0466

#print axioms Audit.P0466.checked
