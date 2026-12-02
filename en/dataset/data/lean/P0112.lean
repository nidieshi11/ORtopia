import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Microtransit-Routing-With-Synchronized-Transfers_TRE_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: fd6ea54c3d35a2cb1525a89a8983b05cabb424513d9fcbba0c0154912ab90ec7
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  originTime : Nat
  destinationTime : Nat
  travel : Nat
  bigM : Nat
  vehicleA : Nat
  vehicleB : Nat
  deriving Repr

end Contract

-- P0112
-- Source: L47
-- Scope: Passenger travel-time constraint at one arc and request for two vehicles. Integral times with at most one binary arc assignment as in L45.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.vehicleA ≤ 1 ∧ x.vehicleB ≤ 1 ∧ x.vehicleA + x.vehicleB ≤ 1 ∧ 0 < x.bigM

def row (x : Input) : Prop :=
  x.originTime + x.travel ≤ x.destinationTime + (1 - (x.vehicleA + x.vehicleB)) * x.bigM

def pass : Input :=
  { originTime := 3, destinationTime := 7, travel := 4, bigM := 10, vehicleA := 0, vehicleB := 1 }

def fail : Input :=
  { originTime := 3, destinationTime := 6, travel := 4, bigM := 10, vehicleA := 0, vehicleB := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0112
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
  hasMargin (x.originTime + x.travel) (x.destinationTime + (1 - (x.vehicleA + x.vehicleB)) * x.bigM)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0112

#print axioms Audit.P0112.checked
