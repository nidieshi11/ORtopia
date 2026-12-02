import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Facility-Or-Route-Service_TRB_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: d0b39719a44e1009d1c64d68536c8e1cbcd4df7b387da9025f806210dbdd7ebf
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  customerDemand : Nat
  routeDemand : Nat
  direct : Nat
  routeUsed : Nat
  capacity : Nat
  opened : Nat
  deriving Repr

end Contract

-- P0414
-- Source: L30
-- Scope: Facility capacity (3) with one directly served customer and one selected route. Integral demands and binary activation, customer and route decisions.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.direct ≤ 1 ∧ x.routeUsed ≤ 1 ∧ x.opened ≤ 1

def row (x : Input) : Prop :=
  x.customerDemand * x.direct + x.routeDemand * x.routeUsed ≤ x.capacity * x.opened

def pass : Input :=
  { customerDemand := 3, routeDemand := 4, direct := 1, routeUsed := 1, capacity := 7, opened := 1 }

def fail : Input :=
  { customerDemand := 3, routeDemand := 4, direct := 1, routeUsed := 1, capacity := 6, opened := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0414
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
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.customerDemand * x.direct + x.routeDemand * x.routeUsed) (x.capacity * x.opened)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0414

#print axioms Audit.P0414.checked
