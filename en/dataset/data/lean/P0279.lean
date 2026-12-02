import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Public-Transit-Parcel-Delivery_TRB_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: db75bd813a9af24676005e3228e1937e41162bf3fc37bfaef6f3bff1af27c39c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stopCost : Int
  lineCost : Int
  fleetCost : Int
  openStop : Int
  openLine : Int
  openFleet : Int
  budget : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L19
-- Scope: Opening budget with one candidate stop, line and fleet. Costs and budget are nonnegative integers and all three activation decisions are binary.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.stopCost ∧
  0 ≤ x.lineCost ∧
  0 ≤ x.fleetCost ∧
  (x.openStop = 0 ∨ x.openStop = 1) ∧
  (x.openLine = 0 ∨ x.openLine = 1) ∧
  (x.openFleet = 0 ∨ x.openFleet = 1) ∧
  0 ≤ x.budget

def row (x : Input) : Prop :=
  x.stopCost * x.openStop + x.lineCost * x.openLine + x.fleetCost * x.openFleet ≤ x.budget

def pass : Input := { stopCost := 2, lineCost := 3, fleetCost := 5, openStop := 1, openLine := 0, openFleet := 1, budget := 7 }
def fail : Input := { stopCost := 2, lineCost := 3, fleetCost := 5, openStop := 1, openLine := 0, openFleet := 1, budget := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0279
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
  hasMargin (x.stopCost * x.openStop + x.lineCost * x.openLine + x.fleetCost * x.openFleet) (x.budget)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0279

#print axioms Audit.P0279.checked
