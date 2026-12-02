import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Chance-Constrained-Public-Transport-Trajectory-Planning_TRB_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: aa8e5e08835d7276ac846daacdd302a8c48ff9f6b4af97873d5d34070d5b5748
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  error : Int
  tol : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L26
-- Scope: Strict terminal timetable position tracking tolerance (35) at one horizon end. The signed difference between reference and actual position and the positive tolerance share a fixed distance unit. Equality at either edge is outside the open interval.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.tol

def row (x : Input) : Prop :=
  -x.tol < x.error ∧ x.error < x.tol

def pass : Input := { error := -2, tol := 3 }
def fail : Input := { error := -3, tol := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0476
open Standard

def positiveMargin (use limit : Int) : Prop := ∃ slack : Int, 0 < slack ∧ use + slack = limit

theorem positiveMargin_spec (a b : Int) : positiveMargin a b ↔ a < b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (positiveMargin (-x.tol) (x.error)) ∧ (positiveMargin (x.error) (x.tol))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, positiveMargin_spec]

end Audit.P0476

#print axioms Audit.P0476.checked
