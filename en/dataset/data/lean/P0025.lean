import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Multi-Hospital-Anesthesiologist-Staffing_OR%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: c7f1ec71b6e89b70c0801274b8b54a094cab5efddf15f66d75d4a58f175bcf91
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  onCall : Nat
  siteA : Nat
  siteB : Nat
  deriving Repr

end Contract

-- P0025
-- Source: L27
-- Scope: One anesthesiologist, two regular sites and the on-call roster in one period. Applies to first-stage binary assignments.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.onCall ≤ 1 ∧ x.siteA ≤ 1 ∧ x.siteB ≤ 1

def row (x : Input) : Prop :=
  x.onCall + x.siteA + x.siteB ≤ 1

def pass : Input :=
  { onCall := 1, siteA := 0, siteB := 0 }

def fail : Input :=
  { onCall := 1, siteA := 1, siteB := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0025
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
  hasMargin (x.onCall + x.siteA + x.siteB) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0025

#print axioms Audit.P0025.checked
