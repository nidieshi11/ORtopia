import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Mixed-Traffic-Speed-And-Spacing-Control_TRC_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 2188f2acbb1acfa607cb21179ad8a115074ddd6dc71599c983cc4bd7d6bee125
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  colA : Int
  colB : Int
  coeffA : Int
  coeffB : Int
  control : Int
  deriving Repr

end Contract

-- P0442
-- Source: L24
-- Scope: One row of the future input data matrix with two columns, at one subsystem. Coefficients, trajectory weights and control use signed integer values.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.control = x.colA * x.coeffA + x.colB * x.coeffB

def pass : Input :=
  { colA := 2, colB := -3, coeffA := 1, coeffB := 2, control := -4 }

def fail : Input :=
  { colA := 2, colB := -3, coeffA := 1, coeffB := 2, control := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0442
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.control) (x.colA * x.coeffA + x.colB * x.coeffB)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0442

#print axioms Audit.P0442.checked
