import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Dynamic-Retail-Pricing-And-Replenishment-With-Unknown-Demand_MS%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 06ae9bfea5afffcd5c4be1645c93b449d997980a245183a87caa50f30a2172d6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Int
  orderUpTo : Int
  demand : Int
  successor : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: One inventory transition with replenishment to at least the prior state. Signed whole-unit ending inventory allows backlog; realized demand here is nonnegative and integral.
-- Source: L15
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.demand

def row (v : Input) : Prop :=
  v.previous ≤ v.orderUpTo ∧ v.successor = v.orderUpTo - v.demand

def pass : Input := ⟨1, 3, 5, -2⟩
def fail : Input := ⟨1, 3, 5, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The one-stage inventory change equals ordered units minus realized demand. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.previous ≤ v.orderUpTo ∧ v.successor - v.previous = (v.orderUpTo - v.previous) - v.demand) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0465
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (hasMargin (v.previous) (v.orderUpTo)) ∧ (balanced (v.successor) (v.orderUpTo - v.demand))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0465

#print axioms Audit.P0465.checked
