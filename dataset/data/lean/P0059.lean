import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Stochastic-Matching-With-Impatient-Participants_OR%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 7806fd754339a3592a42f28302e89bd03bb80d7c692143e2dd0866d3cada0c23
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  sameType : Nat
  crossBelow : Nat
  crossAbove : Nat
  available : Nat
  deriving Repr

end Contract

-- P0059
-- Source: L32
-- Scope: Matching availability for one type. Same-type matches consume two participants; crossBelow and crossAbove are totals matched to lower and higher types.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  2 * x.sameType + x.crossBelow + x.crossAbove ≤ x.available

def pass : Input :=
  { sameType := 2, crossBelow := 1, crossAbove := 2, available := 7 }

def fail : Input :=
  { sameType := 2, crossBelow := 1, crossAbove := 2, available := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0059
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
  hasMargin (2 * x.sameType + x.crossBelow + x.crossAbove) (x.available)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0059

#print axioms Audit.P0059.checked
