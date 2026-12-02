import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Patient-Appointments-With-Waiting-Guarantees_MSOM%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 93d13be01acb12acadf30550d98e385cd228ba7641f582983a27ddc6f37e6593
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  idle : Int
  appointment : Int
  priorCompletion : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L45
-- Scope: Idle-time lower bound at one admissible pair of indices, using integer appointment and predecessor-completion times.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.idle ∧
  0 ≤ x.appointment ∧
  0 ≤ x.priorCompletion

def row (x : Input) : Prop :=
  x.appointment - x.priorCompletion ≤ x.idle

def pass : Input := { idle := 2, appointment := 7, priorCompletion := 5 }
def fail : Input := { idle := 1, appointment := 7, priorCompletion := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0023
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
  hasMargin (x.appointment - x.priorCompletion) (x.idle)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0023

#print axioms Audit.P0023.checked
