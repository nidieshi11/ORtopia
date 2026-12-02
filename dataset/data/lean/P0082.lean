import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Multistage-Resource-Allocation-Under-Uncertainty_OR%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 0b0982a6c63a08ea2d274c2a8af91aa96bd3aefe9ae3b1cc151d2814f5faa0b1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  currentCoef : Int
  current : Int
  previousCoef : Int
  previous : Int
  rhs : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L53
-- Scope: One scalar state-balance row (1b) at a fixed history having positive probability. Current and previous states each have one signed integer coordinate; matrix entries and the RHS are integers.
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.currentCoef * x.current + x.previousCoef * x.previous = x.rhs

def pass : Input := { currentCoef := 2, current := 3, previousCoef := -1, previous := 4, rhs := 2 }
def fail : Input := { currentCoef := 2, current := 3, previousCoef := -1, previous := 4, rhs := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0082
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.currentCoef * x.current + x.previousCoef * x.previous) (x.rhs)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0082

#print axioms Audit.P0082.checked
