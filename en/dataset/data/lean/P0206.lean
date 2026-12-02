import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Berth-Crane-Worker-Truck-Scheduling_TRE_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: fd0a131c3a09cbf6bba8dff0214067cf3ef74693bbb25ee68d4ae04e35467943
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previouslyOccupied : Nat
  occupied : Nat
  startsHere : Nat
  deriving Repr

end Contract

-- P0206
-- Source: L68
-- Scope: Berth start at a noninitial spatial cell (10): a rising edge in consecutive binary occupation indicators forces the berth-start indicator. Rearranged using addition.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.previouslyOccupied ≤ 1 ∧ x.occupied ≤ 1 ∧ x.startsHere ≤ 1

def row (x : Input) : Prop :=
  x.occupied ≤ x.startsHere + x.previouslyOccupied

def pass : Input :=
  { previouslyOccupied := 0, occupied := 1, startsHere := 1 }

def fail : Input :=
  { previouslyOccupied := 0, occupied := 1, startsHere := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0206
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
  hasMargin (x.occupied) (x.startsHere + x.previouslyOccupied)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0206

#print axioms Audit.P0206.checked
