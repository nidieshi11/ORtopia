import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Security-Constrained-Unit-Commitment_IJOC%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 00088b341fa07895e33f89392c0b412e2106a57eb65b47bd918573087b2e7ab9
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  outputA : Nat
  outputB : Nat
  demand : Nat
  reserveA : Nat
  reserveB : Nat
  required : Nat
  deriving Repr

end Contract

-- P0078
-- Source: L22
-- Scope: System balance and reserve adequacy (L22–24) in one hour with two generators, aggregate bus demand and integer MW.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.outputA + x.outputB = x.demand ∧ x.required ≤ x.reserveA + x.reserveB

def pass : Input :=
  { outputA := 4, outputB := 6, demand := 10, reserveA := 2, reserveB := 1, required := 3 }

def fail : Input :=
  { outputA := 4, outputB := 6, demand := 10, reserveA := 2, reserveB := 1, required := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0078
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (balanced (x.outputA + x.outputB) (x.demand)) ∧ (hasMargin (x.required) (x.reserveA + x.reserveB))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0078

#print axioms Audit.P0078.checked
