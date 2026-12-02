import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Capacitated-Single-Depot-Vehicle-Routing_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 03782ffbea6305f44e415570204eb3f1a7e32067d3cc8778b9ff3e51150a197f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  demandA : Nat
  demandB : Nat
  capacity : Nat
  deriving Repr

end Contract

-- P0122
-- Source: L22
-- Scope: Single route with two distinct customers. Each integral demand individually fits the vehicle; the route must handle their combined demand.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.demandA ≤ x.capacity ∧ x.demandB ≤ x.capacity

def row (x : Input) : Prop :=
  x.demandA + x.demandB ≤ x.capacity

def pass : Input :=
  { demandA := 3, demandB := 4, capacity := 7 }

def fail : Input :=
  { demandA := 3, demandB := 4, capacity := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0122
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
  hasMargin (x.demandA + x.demandB) (x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0122

#print axioms Audit.P0122.checked
