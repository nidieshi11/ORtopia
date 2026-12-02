import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Commuter-Metro-Train-Scheduling_TRC_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 48df5b152a0176a42a632bf6d9d5ece736023507aefb4fa1d9144ab4a4e43115
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  timeI : Int
  timeJ : Int
  runI : Int
  runJ : Int
  margin : Int
  bigM : Int
  orderIJ : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L31
-- Scope: Pairwise separation on a non-moving-block segment (both order inequalities). Run times, safety separation and Big-M are integer valued.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.timeI ∧
  0 ≤ x.timeJ ∧
  0 < x.runI ∧
  0 < x.runJ ∧
  0 ≤ x.margin ∧
  0 < x.bigM ∧
  (x.orderIJ = 0 ∨ x.orderIJ = 1)

def row (x : Input) : Prop :=
  x.timeJ + x.runJ + x.margin - x.orderIJ * x.bigM ≤ x.timeI ∧ x.timeI + x.runI + x.margin - (1-x.orderIJ) * x.bigM ≤ x.timeJ

def pass : Input := { timeI := 8, timeJ := 3, runI := 3, runJ := 4, margin := 1, bigM := 30, orderIJ := 0 }
def fail : Input := { timeI := 7, timeJ := 3, runI := 3, runJ := 4, margin := 1, bigM := 30, orderIJ := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0154
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.timeJ + x.runJ + x.margin - x.orderIJ * x.bigM) (x.timeI)) ∧ (hasMargin (x.timeI + x.runI + x.margin - (1-x.orderIJ) * x.bigM) (x.timeJ))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0154

#print axioms Audit.P0154.checked
