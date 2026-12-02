import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Electricity-Trading-And-Generation-Portfolio_OR%EF%BC%88UTD-24%EF%BC%89_2006/lean/Standard.lean
   Normalized LaTeX SHA-256: 8c874f50b6039bea4d8092cdfef02d31327bf9dbd2ceefe3f2da2c0084125a0e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  netHoldings : Int
  spot : Int
  generated : Int
  demand : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Electricity demand balance for one period and segment, with signed integral net forward holdings, spot purchase, generation and demand; restrict the latter two to nonnegative values.
-- Source: L131
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.generated ∧ 0 ≤ v.demand

def row (v : Input) : Prop :=
  v.netHoldings + v.spot + v.generated = v.demand

def pass : Input := ⟨-2, 3, 6, 7⟩
def fail : Input := ⟨-2, 3, 6, 6⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Compute the signed spot trade as the residual demand after generation and forwards. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.spot = v.demand - v.generated - v.netHoldings) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0169
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.netHoldings + v.spot + v.generated) (v.demand)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0169

#print axioms Audit.P0169.checked
