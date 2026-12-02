import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Cooperative-Traffic-Signal-Control_TRC_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 0b7bd2554620ffa8d6c92f234f9b5993ebf4ecd5bf903d173900ac56a785ce8c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  queued : Int
  moving : Int
  occupancy : Int
  capacity : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L27
-- Scope: One traffic link at one time step. Occupancy equals queued plus moving vehicles and is bounded by the link capacity.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.queued ∧
  0 ≤ x.moving ∧
  0 ≤ x.occupancy ∧
  0 ≤ x.capacity

def row (x : Input) : Prop :=
  x.occupancy ≤ x.capacity ∧ x.occupancy = x.queued + x.moving

def pass : Input := { queued := 4, moving := 2, occupancy := 6, capacity := 6 }
def fail : Input := { queued := 4, moving := 2, occupancy := 5, capacity := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0364
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.occupancy) (x.capacity)) ∧ (balanced (x.occupancy) (x.queued + x.moving))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0364

#print axioms Audit.P0364.checked
