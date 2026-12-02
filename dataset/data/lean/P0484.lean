import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Evolutionary-Dynamic-Pickup-And-Delivery-Control_TS_2015/lean/Standard.lean
   Normalized LaTeX SHA-256: ebb68840213dfd9710b55e2b9a912242df9fa828fc8fc7dbedaf4c4a78d6a678
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  before : Int
  pickup : Int
  afterStop : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L54
-- Scope: Onboard passenger count immediately after one scheduled stop. With unit passenger increments, pickup flag one adds one and delivery flag zero removes one. Counts are nonnegative.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.before ∧ 0 ≤ x.afterStop ∧ (x.pickup = 0 ∨ x.pickup = 1)

def row (x : Input) : Prop :=
  x.afterStop = x.before + 2 * x.pickup - 1

def pass : Input := { before := 5, pickup := 0, afterStop := 4 }
def fail : Input := { before := 5, pickup := 0, afterStop := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0484
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.afterStop) (x.before + 2 * x.pickup - 1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0484

#print axioms Audit.P0484.checked
