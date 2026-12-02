import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Color-Constrained-Network-Grouping_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 1907a4f8aed36326f17ec2e700e133deeb003bcffc7b6cbae12f8ac791e93632
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  colorSize : Nat
  alphaCount : Nat
  betaCount : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: For a nonempty color class, beta and alpha counts sum the respective membership indicators. Cross-multiply the mean beta bound and limit alpha to one node of this color.
-- Source: L50
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.colorSize ∧ v.alphaCount ≤ v.colorSize ∧ v.betaCount ≤ v.colorSize

def row (v : Input) : Prop :=
  v.betaCount ≤ v.colorSize * v.alphaCount ∧ v.alphaCount ≤ 1

def pass : Input := ⟨3, 1, 2⟩
def fail : Input := ⟨3, 0, 2⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0435
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (hasMargin (v.betaCount) (v.colorSize * v.alphaCount)) ∧ (hasMargin (v.alphaCount) (1))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0435

#print axioms Audit.P0435.checked
