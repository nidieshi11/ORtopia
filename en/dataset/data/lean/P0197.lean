import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Nonconvex-Quadratic-Planning_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 6bd618c149875261c712dc9d0962496d1a1c045ff6a95d1a901a0611ba6db67a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  crossCoeff : Int
  liftedNum : Int
  boundNum : Int
  scale : Int
  deriving Repr

end Contract

-- P0197
-- Source: L64
-- Scope: A lifted base inequality (L64–67) with n=2, zero linear and diagonal coefficients, and one signed integer off-diagonal coefficient. Lifted entry and RHS lie on a common rational grid; retain the factor two.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.scale ∧ 0 ≤ x.liftedNum ∧ x.liftedNum ≤ x.scale

def row (x : Input) : Prop :=
  2 * x.crossCoeff * x.liftedNum ≤ x.boundNum

def pass : Input :=
  { crossCoeff := 3, liftedNum := 1, boundNum := 6, scale := 4 }

def fail : Input :=
  { crossCoeff := 3, liftedNum := 1, boundNum := 5, scale := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0197
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (2 * x.crossCoeff * x.liftedNum) (x.boundNum)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0197

#print axioms Audit.P0197.checked
