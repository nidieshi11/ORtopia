import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Lost-Sales-Inventory-With-Long-Lead-Times_MOR_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: 852c59df3d70f5c7d3c1faaf4cadaf14334605d236f2388c47ccbfda98da0c04
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stock : Int
  arrival : Int
  demand : Int
  lost : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L33
-- Scope: Lost sales in one period after receipt of the first pipeline order. The negative part of stock plus arrivals minus demand is the nonnegative unmet quantity. The coordinates use whole units.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.stock ∧ 0 ≤ x.arrival ∧ 0 ≤ x.demand ∧ 0 ≤ x.lost

def row (x : Input) : Prop :=
  x.lost = max 0 (x.demand - x.stock - x.arrival)

def pass : Input := { stock := 2, arrival := 3, demand := 8, lost := 3 }
def fail : Input := { stock := 2, arrival := 3, demand := 8, lost := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0490
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.lost) (max 0 (x.demand - x.stock - x.arrival))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0490

#print axioms Audit.P0490.checked
