import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/02_industrial_production_scheduling/Car-Resequencing-With-Body-Storage_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 523f7a25a64c048a935eebff24ab22c6dc67d8ee80cc9158e29757af01ab75c9
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  first : Nat
  second : Nat
  third : Nat
  deriving Repr

end Contract

-- P0020
-- Source: L78
-- Scope: One colour window with maximum run length two and three consecutive positions. Each bit is the indicator that its position has the fixed colour after summing over variants.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.first ≤ 1 ∧ x.second ≤ 1 ∧ x.third ≤ 1

def row (x : Input) : Prop :=
  x.first + x.second + x.third ≤ 2

def pass : Input :=
  { first := 1, second := 0, third := 1 }

def fail : Input :=
  { first := 1, second := 1, third := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0020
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
  hasMargin (x.first + x.second + x.third) (2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0020

#print axioms Audit.P0020.checked
