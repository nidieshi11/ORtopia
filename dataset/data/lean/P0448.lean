import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Time-Dependent-Booking-Capacity-Allocation_OR%EF%BC%88UTD-24%EF%BC%89_2007/lean/Standard.lean
   Normalized LaTeX SHA-256: 601785461281435f54bef89c93515e4c0c030dd9225887613874fbed7eaee2f2
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  remaining : Nat
  requirementA : Nat
  requirementB : Nat
  acceptA : Nat
  acceptB : Nat
  deriving Repr

end Contract

-- P0448
-- Source: L117
-- Scope: Admissible booking controls (L117–119), with one resource and two request classes. Only the arriving class consumes capacity, so the two component bounds apply separately.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.acceptA ≤ 1 ∧ x.acceptB ≤ 1

def row (x : Input) : Prop :=
  x.requirementA * x.acceptA ≤ x.remaining ∧ x.requirementB * x.acceptB ≤ x.remaining

def pass : Input :=
  { remaining := 2, requirementA := 2, requirementB := 2, acceptA := 1, acceptB := 1 }

def fail : Input :=
  { remaining := 1, requirementA := 2, requirementB := 2, acceptA := 1, acceptB := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0448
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
  (hasMargin (x.requirementA * x.acceptA) (x.remaining)) ∧ (hasMargin (x.requirementB * x.acceptB) (x.remaining))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0448

#print axioms Audit.P0448.checked
