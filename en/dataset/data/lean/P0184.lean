import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Supply-Chain-Expansion-Capacity-And-Pricing_TRE_2015/lean/Standard.lean
   Normalized LaTeX SHA-256: 852fa908a1bc6afa833adcd9f4e68ba06573da9ded0ae7d0b6c1dafff40fa095
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  plantsIn : Nat
  warehousesIn : Nat
  current : Nat
  customersOut : Nat
  warehousesOut : Nat
  deriving Repr

end Contract

-- P0184
-- Source: L62
-- Scope: Interior subperiod warehouse inventory balance for one product. Integral flows aggregate incoming plant and warehouse transfers separately and outgoing flows to customers and warehouses.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.previous + x.plantsIn + x.warehousesIn = x.current + x.customersOut + x.warehousesOut

def pass : Input :=
  { previous := 3, plantsIn := 2, warehousesIn := 1, current := 2, customersOut := 3, warehousesOut := 1 }

def fail : Input :=
  { previous := 3, plantsIn := 2, warehousesIn := 1, current := 3, customersOut := 3, warehousesOut := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0184
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.previous + x.plantsIn + x.warehousesIn) (x.current + x.customersOut + x.warehousesOut)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0184

#print axioms Audit.P0184.checked
