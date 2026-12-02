import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/02_industrial_production_scheduling/Multiresource-Job-Shop-Scheduling_POM%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: b4a09004fb377d4faa238bea2f028572329682dc4df885065575aaa77fb8e669
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  priorStart : Int
  priorDuration : Int
  nextStart : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L75
-- Scope: Precedence (6) for a predecessor operation and its successor in integer time.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.priorStart ∧
  0 ≤ x.priorDuration ∧
  0 ≤ x.nextStart

def row (x : Input) : Prop :=
  x.priorStart + x.priorDuration ≤ x.nextStart

def pass : Input := { priorStart := 4, priorDuration := 3, nextStart := 7 }
def fail : Input := { priorStart := 4, priorDuration := 3, nextStart := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0075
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
  hasMargin (x.priorStart + x.priorDuration) (x.nextStart)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0075

#print axioms Audit.P0075.checked
