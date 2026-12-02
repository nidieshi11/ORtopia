import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Day-Ahead-Paratransit-Itinerary-Planning_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 6b522188343ef55736e153d5a08e5e635826a6bc0cf5ec2f7af186365834ff60
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  first : Nat
  second : Nat
  fleet : Nat
  deriving Repr

end Contract

-- P0015
-- Source: L41
-- Scope: Fleet bound for two candidate day-ahead itineraries; both selections are binary.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.first ≤ 1 ∧ x.second ≤ 1

def row (x : Input) : Prop :=
  x.first + x.second ≤ x.fleet

def pass : Input :=
  { first := 1, second := 1, fleet := 2 }

def fail : Input :=
  { first := 1, second := 1, fleet := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0015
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
  hasMargin (x.first + x.second) (x.fleet)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0015

#print axioms Audit.P0015.checked
