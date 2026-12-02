import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Ridesharing-Pricing-And-Driver-Compensation_TRC_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: d9e7a005371c11386eff59e99f0130c5f76f578d05c029d460639255582522a6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  value : Int
  reward : Int
  nextValue : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Bellman row specialized to a deterministic action and successor, with fixed discount 0.97 and signed integral reward and values.
-- Source: L42
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  100 * v.value = 100 * v.reward + 97 * v.nextValue

def pass : Input := ⟨102, 5, 100⟩
def fail : Input := ⟨105, 5, 100⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The signed change relative to immediate reward is 97 percent of future value. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (100 * (v.value - v.reward) = 97 * v.nextValue) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0115
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (100 * v.value) (100 * v.reward + 97 * v.nextValue)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0115

#print axioms Audit.P0115.checked
