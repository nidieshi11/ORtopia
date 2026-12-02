import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Cycling-Network-Accessibility-Design_MSOM%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: e2f838cd056f6cd3a7109a8af408ebf51168a09ad6ed30b99961935af07fff72
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  flowNum : Int
  flowDen : Int
  upgraded : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L55
-- Scope: Edge linking for one origin-destination pair. Flow is represented by a numerator over a positive denominator so the complete rational unit interval is represented; upgrade is binary.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.flowNum ∧
  0 < x.flowDen ∧
  (x.upgraded = 0 ∨ x.upgraded = 1) ∧
  x.flowNum ≤ x.flowDen

def row (x : Input) : Prop :=
  x.flowNum ≤ x.upgraded * x.flowDen

def pass : Input := { flowNum := 1, flowDen := 2, upgraded := 1 }
def fail : Input := { flowNum := 1, flowDen := 2, upgraded := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0429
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
  hasMargin (x.flowNum) (x.upgraded * x.flowDen)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0429

#print axioms Audit.P0429.checked
