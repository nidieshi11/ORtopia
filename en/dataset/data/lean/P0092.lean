import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Disrupted-Rail-Service-With-Short-Turns_TRB_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 0eadcddd0540b5c96ce4e926d198636360ec27208429fca3fa72c45c4c30032f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  departure : Nat
  headway : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Successive service departures at one route origin, in seconds. The nine admissible headways are the multiples of 50 from 100 through 500.
-- Source: L20
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.departure = v.previous + v.headway ∧ 100 ≤ v.headway ∧ v.headway ≤ 500 ∧ v.headway % 50 = 0

def pass : Input := ⟨300, 450, 150⟩
def fail : Input := ⟨300, 425, 125⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0092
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
def reformulated (v : Contract.Input) : Prop :=
  (balanced (v.departure) (v.previous + v.headway)) ∧ ((hasMargin (100) (v.headway)) ∧ ((hasMargin (v.headway) (500)) ∧ (balanced (v.headway % 50) (0))))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0092

#print axioms Audit.P0092.checked
