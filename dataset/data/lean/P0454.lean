import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Guaranteed-And-Spot-Advertising-Allocation_OR%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 1aad2975ea71f8c15d35d7b5e7ff4f0d7795b9b517e341a5e49ba6b5c0e5cfda
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  guaranteed : Nat
  spot : Nat
  denominator : Nat
  deriving Repr

end Contract

-- P0454
-- Source: L19
-- Scope: Allocation of a single impression type across one eligible guaranteed campaign and one spot buyer. Both fractions are numerators over the same positive denominator.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.denominator ∧ x.guaranteed ≤ x.denominator ∧ x.spot ≤ x.denominator

def row (x : Input) : Prop :=
  x.guaranteed + x.spot ≤ x.denominator

def pass : Input :=
  { guaranteed := 3, spot := 2, denominator := 5 }

def fail : Input :=
  { guaranteed := 3, spot := 3, denominator := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0454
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
  hasMargin (x.guaranteed + x.spot) (x.denominator)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0454

#print axioms Audit.P0454.checked
