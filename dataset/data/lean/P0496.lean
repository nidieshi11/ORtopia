import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Dynamic-Pricing-With-Uncertain-Capacities_MS%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: c2aee053a0aa658fe3bc7a3e9cb264386314582ecffdaa34eee3a5cc7c53f47a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  theta : Int
  price : Int
  scale : Int
  cdfNum : Int
  cdfDen : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L74
-- Scope: Nonselling firm continuation price distribution (2) after a sale, for positive posterior and a price from the posterior up to but excluding one. Posterior and price share a positive denominator; the reported CDF has its own denominator. The endpoint atom has a separate row in the source.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.theta ∧ x.theta ≤ x.price ∧ x.price < x.scale ∧ 0 < x.cdfDen ∧ 0 ≤ x.cdfNum ∧ x.cdfNum ≤ x.cdfDen

def row (x : Input) : Prop :=
  x.cdfNum * x.price = x.cdfDen * (x.price - x.theta)

def pass : Input := { theta := 2, price := 6, scale := 8, cdfNum := 2, cdfDen := 3 }
def fail : Input := { theta := 2, price := 6, scale := 8, cdfNum := 1, cdfDen := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0496
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.cdfNum * x.price) (x.cdfDen * (x.price - x.theta))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0496

#print axioms Audit.P0496.checked
