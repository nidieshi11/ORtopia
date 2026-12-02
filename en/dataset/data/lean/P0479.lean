import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Human-Autonomous-Mixed-Platoon-Predictive-Control_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: c0064244bb4b082b675fd53c0bb89e6c8d12861124d2f427a23da738e7ce27cb
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  speed : Int
  step : Int
  accel : Int
  result : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L27
-- Scope: Velocity transition (17b) of one autonomous vehicle in one prediction step. Time and velocity are restricted to integer units; acceleration may be signed.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.speed ∧ 0 < x.step ∧ 0 ≤ x.result

def row (x : Input) : Prop :=
  x.result = x.speed + x.step * x.accel

def pass : Input := { speed := 10, step := 2, accel := -3, result := 4 }
def fail : Input := { speed := 10, step := 2, accel := -3, result := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0479
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.result) (x.speed + x.step * x.accel)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0479

#print axioms Audit.P0479.checked
