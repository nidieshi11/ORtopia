import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Probabilistic-Service-Coverage_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 6c2190c18bf87473ceed34604fab5b35219fcba7c897a96cb31da14993b934be
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  massA : Nat
  massB : Nat
  epsilon : Nat
  scale : Nat
  metA : Nat
  metB : Nat
  deriving Repr

end Contract

-- P0432
-- Source: L31
-- Scope: Two-scenario probability threshold (3). Scenario probabilities and epsilon use numerators over the same positive denominator; satisfaction indicators are binary.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.metA ≤ 1 ∧ x.metB ≤ 1 ∧ 0 < x.scale ∧ x.massA + x.massB = x.scale ∧ x.epsilon < x.scale

def row (x : Input) : Prop :=
  x.scale ≤ x.massA * x.metA + x.massB * x.metB + x.epsilon

def pass : Input :=
  { massA := 7, massB := 3, epsilon := 3, scale := 10, metA := 1, metB := 0 }

def fail : Input :=
  { massA := 7, massB := 3, epsilon := 2, scale := 10, metA := 1, metB := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0432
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
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.scale) (x.massA * x.metA + x.massB * x.metB + x.epsilon)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0432

#print axioms Audit.P0432.checked
