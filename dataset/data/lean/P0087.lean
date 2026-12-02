import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Risk-Aware-Operating-Room-Anesthesiologist-Scheduling_OR%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 71a379ce5506a7bb3ea5f780b72c23fcfa8823de74d908ff6ef09b51f7f9efa0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  assigned : Int
  regular : Int
  calledIn : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L44
-- Scope: Anesthesiologist availability for a single assignment: regular availability plus the call-in flag bound the binary assignment.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.assigned = 0 ∨ x.assigned = 1) ∧
  (x.regular = 0 ∨ x.regular = 1) ∧
  (x.calledIn = 0 ∨ x.calledIn = 1)

def row (x : Input) : Prop :=
  x.assigned ≤ x.regular + x.calledIn

def pass : Input := { assigned := 1, regular := 0, calledIn := 1 }
def fail : Input := { assigned := 1, regular := 0, calledIn := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0087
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
  hasMargin (x.assigned) (x.regular + x.calledIn)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0087

#print axioms Audit.P0087.checked
