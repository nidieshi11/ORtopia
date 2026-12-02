import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/11_information_quantum_technology/Interpretable-Binary-Classification-Rule-Selection_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 24eca001757d4ecbb5fdbd2689d75fafb020adb990956f2559be2a8d65a0c1c3
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  positive : Nat
  featureA : Nat
  featureB : Nat
  selectedA : Nat
  selectedB : Nat
  truth : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: For a single labeled sample with two features, apply BP4-a on positive samples and BP4-b on negative samples (line 52). The class-specific inequalities are one-sided.
-- Source: L46
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.positive ≤ 1 ∧ v.featureA ≤ 1 ∧ v.featureB ≤ 1 ∧ v.selectedA ≤ 1 ∧ v.selectedB ≤ 1 ∧ v.truth ≤ 1

def row (v : Input) : Prop :=
  if v.positive = 1 then v.truth + (1 - v.featureA) * v.selectedA ≤ 1 ∧ v.truth + (1 - v.featureB) * v.selectedB ≤ 1 else 1 ≤ v.truth + (1 - v.featureA) * v.selectedA + (1 - v.featureB) * v.selectedB

def pass : Input := ⟨1, 1, 1, 1, 1, 0⟩
def fail : Input := ⟨0, 1, 1, 1, 1, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0099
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
  if v.positive = 1 then (hasMargin (v.truth + (1 - v.featureA) * v.selectedA) (1)) ∧ (hasMargin (v.truth + (1 - v.featureB) * v.selectedB) (1)) else hasMargin (1) (v.truth + (1 - v.featureA) * v.selectedA + (1 - v.featureB) * v.selectedB)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0099

#print axioms Audit.P0099.checked
