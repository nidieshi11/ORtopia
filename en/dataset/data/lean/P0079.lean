import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/02_industrial_production_scheduling/Uncertain-Processing-Time-Job-Scheduling_IJOC%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 5a18f28f8d230c45376bdab7bac18086e09f78bc3fc12e3effe340977fdf3cce
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  starts : Int
  assigned : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L35
-- Scope: Start-to-assignment link for one resource, job, time and scenario. One is the scheduled start flag, the other the first-stage assignment.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.starts = 0 ∨ x.starts = 1) ∧
  (x.assigned = 0 ∨ x.assigned = 1)

def row (x : Input) : Prop :=
  x.starts ≤ x.assigned

def pass : Input := { starts := 0, assigned := 1 }
def fail : Input := { starts := 1, assigned := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0079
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
  hasMargin (x.starts) (x.assigned)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0079

#print axioms Audit.P0079.checked
