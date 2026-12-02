import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Debt-Constrained-Dynamic-Pricing_MS%EF%BC%88UTD-24%EF%BC%89_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: a728ee168acb419baceb7a22e8f2911e17a0b465628ed27f4180d3f8912940ed
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stock : Int
  value : Int
  price : Int
  nextStock : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L52
-- Scope: An interior-period on-hand inventory transition. A customer buys when willingness to pay reaches the posted price; the positive-part operation also applies at zero stock. Monetary coordinates share an integer unit.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.stock ∧ 0 ≤ x.value ∧ 0 ≤ x.price ∧ 0 ≤ x.nextStock

def row (x : Input) : Prop :=
  x.nextStock = max 0 (x.stock - (if x.value ≥ x.price then 1 else 0))

def pass : Input := { stock := 3, value := 5, price := 5, nextStock := 2 }
def fail : Input := { stock := 3, value := 5, price := 5, nextStock := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0487
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.nextStock) (max 0 (x.stock - (if x.value ≥ x.price then 1 else 0)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0487

#print axioms Audit.P0487.checked
