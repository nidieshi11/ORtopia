import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Production-Distribution-With-Uncertain-Demand_OR%EF%BC%88UTD-24%EF%BC%89_2015/lean/Standard.lean
   Normalized LaTeX SHA-256: 70aa01e55301710724f1a0285e69817b9c333a24353ffc3d91786a791d0081a8
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  shipmentA : Nat
  shipmentB : Nat
  capacity : Nat
  visitDepot : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Vehicle shipment capacity in one period and scenario for two customers with whole-unit deliveries. The depot-visit flag activates capacity.
-- Source: L48
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.visitDepot ≤ 1

def row (v : Input) : Prop :=
  v.shipmentA + v.shipmentB ≤ v.capacity * v.visitDepot

def pass : Input := ⟨3, 4, 7, 1⟩
def fail : Input := ⟨3, 4, 7, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0030
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  hasMargin (v.shipmentA + v.shipmentB) (v.capacity * v.visitDepot)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0030

#print axioms Audit.P0030.checked
