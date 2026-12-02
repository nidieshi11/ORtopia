import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Dynamic-LIFO-Pickup-Delivery_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 1d69cce41265d85b670a05dcd0812caa96b823f863fb6d8cc756e05329a9f70b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  departure : Nat
  travel : Nat
  arrival : Nat
  deriving Repr

end Contract

-- P0278
-- Source: L32
-- Scope: One consecutive pair of factory visits of the same vehicle. Integral departure, arrival and travel times; idle time is allowed while advancing to the next visit.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.departure + x.travel ≤ x.arrival

def pass : Input :=
  { departure := 2, travel := 4, arrival := 7 }

def fail : Input :=
  { departure := 2, travel := 4, arrival := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0278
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
  hasMargin (x.departure + x.travel) (x.arrival)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0278

#print axioms Audit.P0278.checked
