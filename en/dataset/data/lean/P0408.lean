import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Locker-Drone-Delivery-Repositioning_TRB_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: e7708d93d84040b68891ddb869d3e532c7b6747e34c4c048850fc4f2d1bcf4b6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  originCount : Nat
  destinationCount : Nat
  destinationSlots : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: A flight between distinct lockers requires at least one drone at its source and a free slot at its destination. Counts are checked immediately before the flight.
-- Source: L54
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.destinationCount ≤ v.destinationSlots

def row (v : Input) : Prop :=
  0 < v.originCount ∧ v.destinationCount < v.destinationSlots

def pass : Input := ⟨1, 2, 3⟩
def fail : Input := ⟨1, 3, 3⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. After a unit movement the source can pay one drone and the receiver can accommodate one. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (1 ≤ v.originCount ∧ v.destinationCount + 1 ≤ v.destinationSlots) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0408
open Standard

def positiveMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 < slack ∧ use + slack = limit

theorem positiveMargin_spec (a b : Nat) : positiveMargin a b ↔ a < b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (positiveMargin (0) (v.originCount)) ∧ (positiveMargin (v.destinationCount) (v.destinationSlots))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, positiveMargin_spec]

end Audit.P0408

#print axioms Audit.P0408.checked
