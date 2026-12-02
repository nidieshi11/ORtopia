import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Extra-Freight-Train-Scheduling_TRB_2010/lean/Standard.lean
   Normalized LaTeX SHA-256: 2645e9982d189a873756fa8a4b25d78be94715929bce2a3481d2d6c1eeae990c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  selected : Nat
  departure : Nat
  arrival : Nat
  runtime : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Run-time activation for one train, candidate route and leg on the 1440-minute horizon. An inactive route forces both recorded passage times to zero.
-- Source: L11
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.selected ≤ 1 ∧ v.departure ≤ 1440 ∧ v.arrival ≤ 1440

def row (v : Input) : Prop :=
  v.departure ≤ 1440 * v.selected ∧ v.arrival = v.departure + v.runtime * v.selected

def pass : Input := ⟨0, 0, 0, 8⟩
def fail : Input := ⟨0, 0, 8, 8⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0416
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
  (hasMargin (v.departure) (1440 * v.selected)) ∧ (balanced (v.arrival) (v.departure + v.runtime * v.selected))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0416

#print axioms Audit.P0416.checked
