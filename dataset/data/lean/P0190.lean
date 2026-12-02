import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Mixed-Traffic-Intersection-And-Lane-Coordination_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 612310c4ed4ac174116b1b8c713c1cea476429c809e974e9087ff867bd2a050c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arrivalTime : Nat
  distance : Nat
  speedLimit : Nat
  delay : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One vehicle's delay from stop-line distance, arrival time and positive speed limit; whole-number distances, times and speeds. Multiply by the limit to keep division exact.
-- Source: L45
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.speedLimit

def row (v : Input) : Prop :=
  v.delay * v.speedLimit + v.distance = v.arrivalTime * v.speedLimit

def pass : Input := ⟨10, 24, 4, 4⟩
def fail : Input := ⟨10, 24, 4, 5⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0190
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.delay * v.speedLimit + v.distance) (v.arrivalTime * v.speedLimit)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0190

#print axioms Audit.P0190.checked
