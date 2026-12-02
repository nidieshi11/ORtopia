import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/11_information_quantum_technology/Quantum-Control-Under-System-Uncertainty_IJOC%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 857034cab9f1f2c1570f28220fb03abec575165ffff11baf20f41f636eea7aa3
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  controlA : Int
  controlB : Int
  grid : Int
  penaltyNumerator : Int
  deriving Repr

end Contract

-- P0056
-- Source: L19
-- Scope: Control penalty M1 with a single time step and two controls on a shared rational grid. The reported penalty has denominator grid squared.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.grid ∧ 0 ≤ x.controlA ∧ x.controlA ≤ x.grid ∧ 0 ≤ x.controlB ∧ x.controlB ≤ x.grid ∧ 0 ≤ x.penaltyNumerator

def row (x : Input) : Prop :=
  x.penaltyNumerator = (x.controlA + x.controlB - x.grid) ^ 2

def pass : Input :=
  { controlA := 1, controlB := 2, grid := 4, penaltyNumerator := 1 }

def fail : Input :=
  { controlA := 1, controlB := 2, grid := 4, penaltyNumerator := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0056
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.penaltyNumerator) ((x.controlA + x.controlB - x.grid) ^ 2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0056

#print axioms Audit.P0056.checked
