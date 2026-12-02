import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Metro-Fleet-Timetable-Planning_TRB_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 0a62cbf5c7e10aeea44a8dc151f51cedb8774a54d4f5b2aa6d3ef7cbffd92973
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  lineOne : Nat
  lineTwo : Nat
  depotFleet : Nat
  deriving Repr

end Contract

-- P0409
-- Source: L62
-- Scope: Fleet allocation at one depot across the model's two lines. Integral line allocations cannot exceed the vehicles assigned to the depot.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.lineOne + x.lineTwo ≤ x.depotFleet

def pass : Input :=
  { lineOne := 2, lineTwo := 3, depotFleet := 5 }

def fail : Input :=
  { lineOne := 2, lineTwo := 3, depotFleet := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0409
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
  hasMargin (x.lineOne + x.lineTwo) (x.depotFleet)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0409

#print axioms Audit.P0409.checked
