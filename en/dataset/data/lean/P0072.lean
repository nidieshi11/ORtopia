import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Two-Echelon-Truck-Drone-Delivery_TRB_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 9041e53d144592e68848b3b4b808420a94492f6b157fd8410d5abae43d7fc3d6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  truckArrivals : Nat
  droneArrivals : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One customer's unique service, with counts of selected incoming truck arcs and incoming drone assignments across all admissible origins.
-- Source: L45
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.truckArrivals + v.droneArrivals = 1

def pass : Input := ⟨0, 1⟩
def fail : Input := ⟨1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Exactly one of truck or drone supplies the unique incoming service. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.truckArrivals = 1 ∧ v.droneArrivals = 0) ∨ (v.truckArrivals = 0 ∧ v.droneArrivals = 1)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0072
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.truckArrivals + v.droneArrivals) (1)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0072

#print axioms Audit.P0072.checked
