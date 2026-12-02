import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/AC-Grid-Regional-Contingency-Response_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 8a7a645dc8109c628bfc6c1918345ec74e4afad8d8ba4feb078786bb64907d46
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  residual : Int
  slackPlus : Int
  slackMinus : Int
  deriving Repr

end Contract

-- P0439
-- Source: L22
-- Scope: One equality residual component in one contingency state. Signed integral residual denotes the evaluated component of b; its positive and negative relaxation variables are nonnegative.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.slackPlus ∧ 0 ≤ x.slackMinus

def row (x : Input) : Prop :=
  x.residual = x.slackPlus - x.slackMinus

def pass : Input :=
  { residual := -3, slackPlus := 1, slackMinus := 4 }

def fail : Input :=
  { residual := -3, slackPlus := 4, slackMinus := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0439
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.residual) (x.slackPlus - x.slackMinus)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0439

#print axioms Audit.P0439.checked
