import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Distributionally-Robust-Supply-Chain-Profit-Sharing_OR%EF%BC%88UTD-24%EF%BC%89_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: 82ee389d67963113de8e8c06fd8e80cc0f0a3073e9e939ffbf8fe26cd80c7a01
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  share : Int
  total : Int
  unitWholesale : Int
  unitCost : Int
  capacity : Int
  retailer : Int
  supplier : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Profit division with supplier share in hundredths. Retain signed integral aggregate and party profits, unit wholesale price, unit production cost and whole-unit capacity; both party equations are scaled by 100.
-- Source: L36
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.share ∧ v.share ≤ 100 ∧ 0 ≤ v.unitWholesale ∧ 0 ≤ v.unitCost ∧ 0 ≤ v.capacity

def row (v : Input) : Prop :=
  100 * v.retailer = (100 - v.share) * v.total ∧ 100 * v.supplier = v.share * v.total + 100 * (v.unitWholesale - v.unitCost) * v.capacity

def pass : Input := ⟨25, 12, 6, 4, 3, 9, 9⟩
def fail : Input := ⟨25, 12, 6, 4, 3, 9, 3⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0456
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (balanced (100 * v.retailer) ((100 - v.share) * v.total)) ∧ (balanced (100 * v.supplier) (v.share * v.total + 100 * (v.unitWholesale - v.unitCost) * v.capacity))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0456

#print axioms Audit.P0456.checked
