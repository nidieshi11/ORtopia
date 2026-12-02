import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Time-Dependent-Pickup-Delivery_TRB_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: ed9ea688852cb46c65056707357aae634f8e3d003b4da157f9e7cbc08f9ba574
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  totalProfit : Int
  timeRate : Int
  duration : Int
  fixedCost : Int
  contribution : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L27
-- Scope: Objective contribution for a selected route with integer revenues, integer time, time cost, and fixed cost Z. TotalProfit is the sum over the orders served on that route.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.totalProfit ∧
  0 ≤ x.timeRate ∧
  0 ≤ x.duration ∧
  0 ≤ x.fixedCost

def row (x : Input) : Prop :=
  x.contribution = x.totalProfit - x.timeRate * x.duration - x.fixedCost

def pass : Input := { totalProfit := 15, timeRate := 2, duration := 4, fixedCost := 3, contribution := 4 }
def fail : Input := { totalProfit := 15, timeRate := 2, duration := 4, fixedCost := 3, contribution := 7 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0415
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.contribution) (x.totalProfit - x.timeRate * x.duration - x.fixedCost)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0415

#print axioms Audit.P0415.checked
