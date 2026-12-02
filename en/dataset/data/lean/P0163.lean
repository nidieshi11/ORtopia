import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Electric-Truck-Port-Drayage-And-Charging_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 73f1924476c47e563c53f69a62ad4a0216be8038d90885a5569a4801d6952394
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arrival : Nat
  start : Nat
  finish : Nat
  nextDeparture : Nat
  period : Nat
  active : Nat
  deriving Repr

end Contract

-- P0163
-- Source: L60
-- Scope: One charging visit. Start follows the arrival period, finish precedes or equals next departure, and activity for an integer period is determined by the half-open interval (L60–61).

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.active ≤ 1

def row (x : Input) : Prop :=
  x.arrival + 1 ≤ x.start ∧ x.start ≤ x.finish ∧ x.finish ≤ x.nextDeparture ∧ (x.active = 1 ↔ x.start ≤ x.period ∧ x.period < x.finish)

def pass : Input :=
  { arrival := 1, start := 2, finish := 4, nextDeparture := 5, period := 4, active := 0 }

def fail : Input :=
  { arrival := 1, start := 2, finish := 4, nextDeparture := 5, period := 4, active := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0163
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
  (hasMargin (x.arrival + 1) (x.start)) ∧ ((hasMargin (x.start) (x.finish)) ∧ ((hasMargin (x.finish) (x.nextDeparture)) ∧ (x.active = 1 ↔ x.start ≤ x.period ∧ x.period < x.finish)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0163

#print axioms Audit.P0163.checked
