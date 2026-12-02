import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Predictive-Eco-Driving-On-Signalized-Arterials_TRB_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 72b19f0512dc41884f9e5951c9962543fb299d92a9356e4ab0fbde459304f61b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  dualQ : Int
  dualP : Int
  dotMean : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L23
-- Scope: One coordinate of the dual cross-moment consistency equality at a fixed prediction time. The matrix-times-mean contribution is supplied as an evaluated dot product; all three values are in common signed units.
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.dualQ = -x.dualP - x.dotMean

def pass : Input := { dualQ := -5, dualP := 3, dotMean := 2 }
def fail : Input := { dualQ := -4, dualP := 3, dotMean := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0477
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.dualQ) (-x.dualP - x.dotMean)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0477

#print axioms Audit.P0477.checked
