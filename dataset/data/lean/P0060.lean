import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Scenario-Based-Resource-Allocation_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: cddaa16b6e9519bb2397ce3f316bccdc012532771448f8c3f2a54272b5b937c5
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  costA : Int
  unitsA : Int
  costB : Int
  unitsB : Int
  target : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L64
-- Scope: Resource equality (25b) for two allocations with integer coefficients, allocations and target. Signed coefficients and target are permitted.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.unitsA ∧
  0 ≤ x.unitsB

def row (x : Input) : Prop :=
  x.costA * x.unitsA + x.costB * x.unitsB = x.target

def pass : Input := { costA := 2, unitsA := 4, costB := -3, unitsB := 1, target := 5 }
def fail : Input := { costA := 2, unitsA := 4, costB := -3, unitsB := 1, target := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0060
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.costA * x.unitsA + x.costB * x.unitsB) (x.target)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0060

#print axioms Audit.P0060.checked
