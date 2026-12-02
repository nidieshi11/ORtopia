import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Truck-And-Robot-Delivery-Coordination_TRE_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: 004fde66a20831f13b8a93f95afb5fbd3b3814bfcd5363b04767c20d76ea69e9
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  truckTime : Int
  robotTime : Int
  duration : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L25
-- Scope: Duration of one combined truck/robot operation after computing the two path times. These are nonnegative integer durations; an empty robot path has zero duration.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.truckTime ∧
  0 ≤ x.robotTime ∧
  0 ≤ x.duration

def row (x : Input) : Prop :=
  x.duration = max x.truckTime x.robotTime

def pass : Input := { truckTime := 4, robotTime := 7, duration := 7 }
def fail : Input := { truckTime := 4, robotTime := 7, duration := 11 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0177
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.duration) (max x.truckTime x.robotTime)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0177

#print axioms Audit.P0177.checked
