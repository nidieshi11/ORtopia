import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Ghost-Kitchen-Meal-Preparation-And-Delivery_TS_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 9353998f3b7050d0ebab0cb558e52398cb1ba4f9ecb8784a66c47163c8917f4b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  adjacent : Int
  firstOnVehicle : Int
  secondOnVehicle : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L167
-- Scope: Appendix (A10) at a fixed pair of distinct orders, vehicle and departure period. A selected adjacency requires both orders to be on that departure.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.adjacent = 0 ∨ x.adjacent = 1) ∧
  (x.firstOnVehicle = 0 ∨ x.firstOnVehicle = 1) ∧
  (x.secondOnVehicle = 0 ∨ x.secondOnVehicle = 1)

def row (x : Input) : Prop :=
  2 * x.adjacent ≤ x.firstOnVehicle + x.secondOnVehicle

def pass : Input := { adjacent := 1, firstOnVehicle := 1, secondOnVehicle := 1 }
def fail : Input := { adjacent := 1, firstOnVehicle := 1, secondOnVehicle := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0461
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (2 * x.adjacent) (x.firstOnVehicle + x.secondOnVehicle)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0461

#print axioms Audit.P0461.checked
