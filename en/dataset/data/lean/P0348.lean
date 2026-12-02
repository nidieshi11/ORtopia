import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Charging-Scheduling_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 7421eee50da84b5d603b2ad524e7282f2a675082b9c8905810589e9af92809ce
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  selected : Nat
  successor : Nat
  predecessor : Nat
  tripUse : Nat
  deadhead : Nat
  deriving Repr

end Contract

-- P0348
-- Source: L44
-- Scope: Battery propagation (9a) on a trip-to-trip arc, integer energy. Upon selection, successor charge is at most predecessor charge net of the trip and deadhead consumption.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.selected ≤ 1

def row (x : Input) : Prop :=
  x.selected = 1 → x.successor + x.tripUse + x.deadhead ≤ x.predecessor

def pass : Input :=
  { selected := 1, successor := 4, predecessor := 8, tripUse := 3, deadhead := 1 }

def fail : Input :=
  { selected := 1, successor := 5, predecessor := 8, tripUse := 3, deadhead := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0348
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
  x.selected = 1 → (hasMargin (x.successor + x.tripUse + x.deadhead) (x.predecessor))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0348

#print axioms Audit.P0348.checked
