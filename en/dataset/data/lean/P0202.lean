import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Two-Story-Container-Port-Planning_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 82accf22b575cdcd5368b412922678d408dd84f1bacb347a57d62de4e8d4970a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  upperLevel : Int
  lowerLevel : Int
  totalCranes : Int
  periodLimit : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L21
-- Scope: The two-level crane count in one scenario-period must fit both the port-wide crane pool and its period power-derived limit.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.upperLevel ∧
  0 ≤ x.lowerLevel ∧
  0 ≤ x.totalCranes ∧
  0 ≤ x.periodLimit

def row (x : Input) : Prop :=
  x.upperLevel + x.lowerLevel ≤ min x.totalCranes x.periodLimit

def pass : Input := { upperLevel := 3, lowerLevel := 4, totalCranes := 9, periodLimit := 7 }
def fail : Input := { upperLevel := 3, lowerLevel := 4, totalCranes := 9, periodLimit := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0202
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
  hasMargin (x.upperLevel + x.lowerLevel) (min x.totalCranes x.periodLimit)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0202

#print axioms Audit.P0202.checked
