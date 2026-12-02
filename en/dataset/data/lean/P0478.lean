import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Condition-Based-Railway-Infrastructure-Maintenance_TRC_2017/lean/Standard.lean
   Normalized LaTeX SHA-256: 0773d7021f8535b76260bd92a5e2739cf349b8744f48354d61e81a63a11d7842
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  successes : Int
  scenarios : Int
  thresholdNum : Int
  thresholdDen : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L10
-- Scope: Chance constraint on technical intervention opportunities. In a finite equiprobable scenario sample, successes count scenarios whose TIO residual is nonpositive. The required probability is supplied as a rational fraction.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.scenarios ∧ 0 ≤ x.successes ∧ x.successes ≤ x.scenarios ∧ 0 < x.thresholdDen ∧ 0 ≤ x.thresholdNum ∧ x.thresholdNum ≤ x.thresholdDen

def row (x : Input) : Prop :=
  x.successes * x.thresholdDen ≥ x.thresholdNum * x.scenarios

def pass : Input := { successes := 3, scenarios := 4, thresholdNum := 3, thresholdDen := 4 }
def fail : Input := { successes := 2, scenarios := 4, thresholdNum := 3, thresholdDen := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0478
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
  hasMargin (x.thresholdNum * x.scenarios) (x.successes * x.thresholdDen)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0478

#print axioms Audit.P0478.checked
