import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Truck-Drone-Delivery-With-Service-Rejection_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 78e44ab6df7ed130665d9a20cb5ddcc4f1a81d9dd1b40aaba634a6908def02b2
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  demandA : Nat
  demandB : Nat
  truckA : Nat
  droneA : Nat
  truckB : Nat
  droneB : Nat
  capacity : Nat
  deriving Repr

end Contract

-- P0145
-- Source: L23
-- Scope: Truck payload bound for one team and two customers. A customer's demand consumes truck capacity whether delivered by truck or drone. Integral quantities and exclusive service modes.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.truckA ≤ 1 ∧ x.droneA ≤ 1 ∧ x.truckB ≤ 1 ∧ x.droneB ≤ 1 ∧ x.truckA + x.droneA ≤ 1 ∧ x.truckB + x.droneB ≤ 1

def row (x : Input) : Prop :=
  x.demandA * (x.truckA + x.droneA) + x.demandB * (x.truckB + x.droneB) ≤ x.capacity

def pass : Input :=
  { demandA := 3, demandB := 4, truckA := 1, droneA := 0, truckB := 0, droneB := 1, capacity := 7 }

def fail : Input :=
  { demandA := 3, demandB := 4, truckA := 1, droneA := 0, truckB := 0, droneB := 1, capacity := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0145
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
  hasMargin (x.demandA * (x.truckA + x.droneA) + x.demandB * (x.truckB + x.droneB)) (x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0145

#print axioms Audit.P0145.checked
