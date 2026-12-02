import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/10_emergency_response/Opioid-Emergency-Drone-Base-Planning_OR%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 2545b0cab06fc023f649675988704964165efaeb37b6defcb169f151f24cd584
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  opened : Int
  oneDrone : Int
  twoDrones : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L37
-- Scope: Base opening versus fleet level (9c) at one base with binary indicators for one and two drones. The separate exclusivity constraint (9e) is outside this row.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.opened = 0 ∨ x.opened = 1) ∧
  (x.oneDrone = 0 ∨ x.oneDrone = 1) ∧
  (x.twoDrones = 0 ∨ x.twoDrones = 1)

def row (x : Input) : Prop :=
  x.opened ≤ x.oneDrone + 2 * x.twoDrones ∧ x.oneDrone + 2 * x.twoDrones ≤ 2 * x.opened

def pass : Input := { opened := 1, oneDrone := 0, twoDrones := 1 }
def fail : Input := { opened := 0, oneDrone := 1, twoDrones := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0018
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
  (hasMargin (x.opened) (x.oneDrone + 2 * x.twoDrones)) ∧ (hasMargin (x.oneDrone + 2 * x.twoDrones) (2 * x.opened))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0018

#print axioms Audit.P0018.checked
