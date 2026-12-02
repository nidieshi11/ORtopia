import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Truck-Drone-Delivery-With-Stop-Clustering_TRC_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: aaff8cb36fbfb1ecf6d6227b6c8dc6590910ad08db8e764e31728549b96673d0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  distance : Nat
  rangeLimit : Nat
  assigned : Nat
  deriving Repr

end Contract

-- P0085
-- Source: L45
-- Scope: Drone range bound (8) for one assignment. Euclidean distance and range take nonnegative integral values; an unassigned pair incurs zero range requirement.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.assigned ≤ 1

def row (x : Input) : Prop :=
  x.distance * x.assigned ≤ x.rangeLimit

def pass : Input :=
  { distance := 4, rangeLimit := 4, assigned := 1 }

def fail : Input :=
  { distance := 5, rangeLimit := 4, assigned := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0085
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
  hasMargin (x.distance * x.assigned) (x.rangeLimit)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0085

#print axioms Audit.P0085.checked
