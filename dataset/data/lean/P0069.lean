import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Multi-Generator-Commitment-And-Reserves_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: d5abb1fdccbc79d3d4dec662484c39b7cd6cdac95ac0118f3cd1a21e7631ee79
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  current : Nat
  previous : Nat
  ramp : Nat
  startupRamp : Nat
  previousOn : Nat
  started : Nat
  deriving Repr

end Contract

-- P0069
-- Source: L36
-- Scope: One generator ramp-up inequality, with nonnegative integer power levels and rates. The online flag is from the previous period and the startup flag from the current period.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.previousOn ≤ 1 ∧ x.started ≤ 1

def row (x : Input) : Prop :=
  x.current ≤ x.previous + x.ramp * x.previousOn + x.startupRamp * x.started

def pass : Input :=
  { current := 6, previous := 4, ramp := 2, startupRamp := 5, previousOn := 1, started := 0 }

def fail : Input :=
  { current := 7, previous := 4, ramp := 2, startupRamp := 5, previousOn := 1, started := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0069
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
  hasMargin (x.current) (x.previous + x.ramp * x.previousOn + x.startupRamp * x.started)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0069

#print axioms Audit.P0069.checked
