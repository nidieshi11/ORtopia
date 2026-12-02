import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Green-Technology-Consumer-Subsidies_MS%EF%BC%88UTD-24%EF%BC%89_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: 9df6d5e1abea1d353adb2aa06988ec7334204bbf530b1fd582e920067e02cb56
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  quantity : Int
  meanA : Int
  meanB : Int
  target : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L12
-- Scope: Expected sales target under a fixed supplier response. Partition the shock law into two equiprobable events. The two reported conditional mean sales already account for the cap at production and use a common unit with the sales target.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.meanA ∧ x.meanA ≤ x.quantity ∧ 0 ≤ x.meanB ∧ x.meanB ≤ x.quantity ∧ 0 ≤ x.target

def row (x : Input) : Prop :=
  x.meanA + x.meanB ≥ 2 * x.target

def pass : Input := { quantity := 6, meanA := 3, meanB := 5, target := 4 }
def fail : Input := { quantity := 6, meanA := 3, meanB := 5, target := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0473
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
  hasMargin (2 * x.target) (x.meanA + x.meanB)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0473

#print axioms Audit.P0473.checked
