import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Retail-Drone-Delivery-Network_POM%EF%BC%88UTD-24%EF%BC%89_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: 124b2a99ad8f7d2ee3639604a24fd8c8e8f12b91ff8575f38a364be3ea32ed0e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  centers : Nat
  numerator : Nat
  denominator : Nat
  deriving Repr

end Contract

-- P0039
-- Source: L22
-- Scope: Service-arc coverage bound for integer network size n and arc length beta = pi times numerator/denominator. Cancel the positive factor pi in (P^M).

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.denominator

def row (x : Input) : Prop :=
  x.centers * x.numerator ≤ x.denominator

def pass : Input :=
  { centers := 3, numerator := 1, denominator := 3 }

def fail : Input :=
  { centers := 4, numerator := 1, denominator := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0039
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
  hasMargin (x.centers * x.numerator) (x.denominator)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0039

#print axioms Audit.P0039.checked
