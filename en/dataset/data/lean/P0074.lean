import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Market-Informed-Robust-Portfolio-Selection_OR%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 975497222bba22284a685d36cbdd5ebffe7618095fbfb91a0b04d59c0af71b39
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  alpha : Int
  weight : Int
  multiplier : Int
  scale : Int
  deriving Repr

end Contract

-- P0074
-- Source: L71
-- Scope: First second-order-cone constraint (L71–77) in scalar dimension with epsilon = 1. Alpha, w, and lambda1 use integer numerators over a common denominator. Bounds on w and lambda1 ensure a nonnegative cone right-hand side; squaring is exact.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.scale ∧ 0 ≤ x.weight ∧ x.weight ≤ x.scale ∧ 0 ≤ x.multiplier

def row (x : Input) : Prop :=
  4 * x.alpha ^ 2 + (x.scale - x.weight - x.multiplier) ^ 2 ≤ (x.scale - x.weight + x.multiplier) ^ 2

def pass : Input :=
  { alpha := 1, weight := 1, multiplier := 1, scale := 2 }

def fail : Input :=
  { alpha := 2, weight := 1, multiplier := 1, scale := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0074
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
  hasMargin (4 * x.alpha ^ 2 + (x.scale - x.weight - x.multiplier) ^ 2) ((x.scale - x.weight + x.multiplier) ^ 2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0074

#print axioms Audit.P0074.checked
