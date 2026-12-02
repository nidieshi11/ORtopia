import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Surgery-Scheduling-With-Expected-Overtime-Costs_OR%EF%BC%88UTD-24%EF%BC%89_2017/lean/Standard.lean
   Normalized LaTeX SHA-256: 063ef57d71c5d853167dc12223708120650f7aeda942cd2e41d2ecbe1c93fc9e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  assigned : Nat
  regular : Nat
  called : Nat
  deriving Repr

end Contract

-- P0181
-- Source: L46
-- Scope: One surgery and anesthesiologist: assignment is bounded by regular availability plus the on-call selection. Binary entries in one schedule.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.assigned ≤ 1 ∧ x.regular ≤ 1 ∧ x.called ≤ 1

def row (x : Input) : Prop :=
  x.assigned ≤ x.regular + x.called

def pass : Input :=
  { assigned := 1, regular := 0, called := 1 }

def fail : Input :=
  { assigned := 1, regular := 0, called := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0181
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
  hasMargin (x.assigned) (x.regular + x.called)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0181

#print axioms Audit.P0181.checked
