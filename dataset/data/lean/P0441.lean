import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Purchase-Subsidies-And-Retail-Pricing_POM%EF%BC%88UTD-24%EF%BC%89_2017/lean/Standard.lean
   Normalized LaTeX SHA-256: c68d7d177207cc5ba76b8ae84a703c62d71ef349a991e81de351f7f173c9e8de
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  capacity : Int
  demand : Int
  price : Int
  cost : Int
  subsidy : Int
  profit : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Realized retailer profit for one demand observation under the purchase subsidy. Integer quantities, prices, cost and per-unit subsidy; profit may be negative.
-- Source: L54
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.capacity ∧ 0 ≤ v.demand ∧ 0 ≤ v.price ∧ 0 ≤ v.cost ∧ 0 ≤ v.subsidy

def row (v : Input) : Prop :=
  v.profit = v.price * min v.capacity v.demand - v.cost * v.capacity + v.subsidy * v.capacity

def pass : Input := ⟨7, 4, 6, 4, 1, 3⟩
def fail : Input := ⟨7, 4, 6, 4, 1, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0441
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.profit) (v.price * min v.capacity v.demand - v.cost * v.capacity + v.subsidy * v.capacity)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0441

#print axioms Audit.P0441.checked
