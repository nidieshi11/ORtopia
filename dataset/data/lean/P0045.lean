import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Constrained-Targeted-Marketing-Allocation_MktSci%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 21e22605c6f0ef94f715753958b552282cf87efa9a25ac2e731f4c116abdb39d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  firstTotal : Nat
  secondTotal : Nat
  firstSize : Nat
  secondSize : Nat
  grid : Nat
  deriving Repr

end Contract

-- P0045
-- Source: L32
-- Scope: One ordered pair of groups and one treatment in the fairness bound L32–35. Compare average allocations on a common grid with lambda = 1 and g = 0.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.firstSize ∧ 0 < x.secondSize ∧ 0 < x.grid ∧ x.firstTotal ≤ x.firstSize * x.grid ∧ x.secondTotal ≤ x.secondSize * x.grid

def row (x : Input) : Prop :=
  x.firstTotal * x.secondSize ≤ x.secondTotal * x.firstSize

def pass : Input :=
  { firstTotal := 2, secondTotal := 3, firstSize := 2, secondSize := 3, grid := 2 }

def fail : Input :=
  { firstTotal := 2, secondTotal := 2, firstSize := 2, secondSize := 3, grid := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0045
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
  hasMargin (x.firstTotal * x.secondSize) (x.secondTotal * x.firstSize)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0045

#print axioms Audit.P0045.checked
