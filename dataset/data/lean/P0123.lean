import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Fixed-Route-And-Demand-Responsive-Transit_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 034815afbe0c440f4fdac5da58fe6c4c03ad54fadd65ef48d83399526f9ca042
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stops : Int
  minimum : Int
  maximum : Int
  dwell : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L20
-- Scope: Stop activation for one vehicle at one stop. The stop indicator bounds integer dwell above and below by the two stop-specific parameters.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.stops = 0 ∨ x.stops = 1) ∧
  0 ≤ x.minimum ∧
  0 ≤ x.maximum ∧
  0 ≤ x.dwell ∧
  x.minimum ≤ x.maximum

def row (x : Input) : Prop :=
  x.minimum * x.stops ≤ x.dwell ∧ x.dwell ≤ x.maximum * x.stops

def pass : Input := { stops := 1, minimum := 2, maximum := 5, dwell := 3 }
def fail : Input := { stops := 0, minimum := 2, maximum := 5, dwell := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0123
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
  (hasMargin (x.minimum * x.stops) (x.dwell)) ∧ (hasMargin (x.dwell) (x.maximum * x.stops))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0123

#print axioms Audit.P0123.checked
