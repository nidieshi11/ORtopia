import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Stochastic-Inventory-Routing-With-Direct-Deliveries_TS_2002/lean/Standard.lean
   Normalized LaTeX SHA-256: b3cf2eeb2b6841df9117d441952c7241f36548e6dbb8495989955b0643dd8f80
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  tripA : Int
  tripB : Int
  countA : Int
  countB : Int
  fleet : Int
  horizon : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L19
-- Scope: Two customers in the knapsack continuation-value approximation (5). Each allocated trip consumes its customer’s round-trip time. The fleet provides the number of vehicles times the per-vehicle time budget.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.tripA ∧ 0 < x.tripB ∧ 0 ≤ x.countA ∧ 0 ≤ x.countB ∧ 0 < x.fleet ∧ 0 < x.horizon

def row (x : Input) : Prop :=
  x.tripA * x.countA + x.tripB * x.countB ≤ x.fleet * x.horizon

def pass : Input := { tripA := 2, tripB := 3, countA := 2, countB := 2, fleet := 2, horizon := 5 }
def fail : Input := { tripA := 2, tripB := 3, countA := 2, countB := 3, fleet := 2, horizon := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0492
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
  hasMargin (x.tripA * x.countA + x.tripB * x.countB) (x.fleet * x.horizon)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0492

#print axioms Audit.P0492.checked
