import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Dynamic-Assortment-Selection-With-Outlier-Customers_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: c1059b2b980ab1ef86c45e7e15f321b470032ab485c6501999de708aeaae21c5
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  attractionA : Nat
  attractionB : Nat
  attractionScale : Nat
  probNumerator : Nat
  probDenominator : Nat
  deriving Repr

end Contract

-- P0469
-- Source: L47
-- Scope: Typical customer's first-item purchase probability on a two-item offer. Attraction values use a common rational denominator with outside attraction one. The reported probability has its own positive denominator.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.attractionScale ∧ 0 < x.probDenominator ∧ x.probNumerator ≤ x.probDenominator ∧ x.attractionA ≤ x.attractionScale ∧ x.attractionB ≤ x.attractionScale

def row (x : Input) : Prop :=
  x.probNumerator * (x.attractionScale + x.attractionA + x.attractionB) = x.probDenominator * x.attractionA

def pass : Input :=
  { attractionA := 1, attractionB := 1, attractionScale := 2, probNumerator := 1, probDenominator := 4 }

def fail : Input :=
  { attractionA := 1, attractionB := 1, attractionScale := 2, probNumerator := 1, probDenominator := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0469
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.probNumerator * (x.attractionScale + x.attractionA + x.attractionB)) (x.probDenominator * x.attractionA)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0469

#print axioms Audit.P0469.checked
