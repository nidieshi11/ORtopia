import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Electric-Pickup-Delivery-With-Queues_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 9a8c20b7b3ae95204a876acdbc086fbf033f7b7c3e3130d92c0371ec08717421
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  departure : Nat
  service : Nat
  travel : Nat
  arrival : Nat
  bigM : Nat
  used : Nat
  deriving Repr

end Contract

-- P0011
-- Source: L116
-- Scope: The two travel-time inequalities (20) and (21) for one arc from a depot or order, on nonnegative integral times. Selecting the arc fixes arrival at departure plus service and travel.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.used ≤ 1 ∧ 0 < x.bigM

def row (x : Input) : Prop :=
  x.departure + x.service + x.travel ≤ x.arrival + x.bigM * (1 - x.used) ∧ x.arrival ≤ x.departure + x.service + x.travel + x.bigM * (1 - x.used)

def pass : Input :=
  { departure := 2, service := 1, travel := 3, arrival := 6, bigM := 10, used := 1 }

def fail : Input :=
  { departure := 2, service := 1, travel := 3, arrival := 7, bigM := 10, used := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0011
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
  (hasMargin (x.departure + x.service + x.travel) (x.arrival + x.bigM * (1 - x.used))) ∧ (hasMargin (x.arrival) (x.departure + x.service + x.travel + x.bigM * (1 - x.used)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0011

#print axioms Audit.P0011.checked
