import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Disrupted-Flight-And-Aircraft-Recovery_TRB_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: 9fb0708e3c82a53809107e937120e39cd31b0f22312bed4a306f2f560ee85eb6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  servesA : Int
  selectedA : Int
  servesB : Int
  selectedB : Int
  canceled : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L24
-- Scope: Flight coverage (2) for one flight, one aircraft and two candidate rotations. Each route has its own incidence and selection flag.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.servesA = 0 ∨ x.servesA = 1) ∧
  (x.selectedA = 0 ∨ x.selectedA = 1) ∧
  (x.servesB = 0 ∨ x.servesB = 1) ∧
  (x.selectedB = 0 ∨ x.selectedB = 1) ∧
  (x.canceled = 0 ∨ x.canceled = 1)

def row (x : Input) : Prop :=
  x.servesA * x.selectedA + x.servesB * x.selectedB + x.canceled = 1

def pass : Input := { servesA := 1, selectedA := 0, servesB := 1, selectedB := 1, canceled := 0 }
def fail : Input := { servesA := 1, selectedA := 0, servesB := 1, selectedB := 1, canceled := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0046
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.servesA * x.selectedA + x.servesB * x.selectedB + x.canceled) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0046

#print axioms Audit.P0046.checked
