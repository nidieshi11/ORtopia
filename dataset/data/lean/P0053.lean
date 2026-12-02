import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Equitable-Opioid-Treatment-Facility-Funding_MSOM%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 28309cb829957c6be3acd145e95e311dc8f45adb0d387b84d423f868cafe1d86
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  facilityCount : Int
  allowance : Int
  overBudget : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L63
-- Scope: Facility over-budget epigraph at integer values. FacilityCount aggregates facilities across counties, and allowance denotes N.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.facilityCount ∧
  0 ≤ x.allowance ∧
  0 ≤ x.overBudget

def row (x : Input) : Prop :=
  x.facilityCount - x.allowance ≤ x.overBudget

def pass : Input := { facilityCount := 8, allowance := 5, overBudget := 3 }
def fail : Input := { facilityCount := 8, allowance := 5, overBudget := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0053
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
  hasMargin (x.facilityCount - x.allowance) (x.overBudget)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0053

#print axioms Audit.P0053.checked
