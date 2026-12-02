import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Finite-Horizon-Resource-Budget-Allocation_MS%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 25457d12a5c0f20c80372bd318a1b8a464910f1a313137f1ecbece237c777fa4
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  useFirst : Nat
  useSecond : Nat
  useThird : Nat
  budget : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One resource budget over three periods. The three inputs are realized integral nonnegative resource consumptions at chosen actions. Other budgets and the reward functions are outside this row.
-- Source: L9
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.useFirst + v.useSecond + v.useThird ≤ v.budget

def pass : Input := ⟨2, 5, 3, 10⟩
def fail : Input := ⟨2, 5, 3, 9⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Check sequential residual capacity as the budget is spent. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.useFirst ≤ v.budget ∧ v.useSecond ≤ v.budget - v.useFirst ∧ v.useThird ≤ v.budget - v.useFirst - v.useSecond) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0453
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
def reformulated (v : Contract.Input) : Prop :=
  hasMargin (v.useFirst + v.useSecond + v.useThird) (v.budget)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0453

#print axioms Audit.P0453.checked
