import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Power-System-Maintenance-Scheduling_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: f88c90ec45a232959d6be464f79affe249bfcfcf6812906bbbf2ef9bf64c7a3d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  matchA : Nat
  matchB : Nat
  matchC : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: An infeasible maintenance schedule on three distinct components, one forbidden start period per component. The cut excludes exactly simultaneous agreement on all three.
-- Source: L60
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.matchA ≤ 1 ∧ v.matchB ≤ 1 ∧ v.matchC ≤ 1

def row (v : Input) : Prop :=
  v.matchA + v.matchB + v.matchC ≤ 2

def pass : Input := ⟨1, 0, 1⟩
def fail : Input := ⟨1, 1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. At least one component diverges from the forbidden schedule. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.matchA = 0 ∨ v.matchB = 0 ∨ v.matchC = 0) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0214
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
  hasMargin (v.matchA + v.matchB + v.matchC) (2)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0214

#print axioms Audit.P0214.checked
