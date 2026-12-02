import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Markov-Modulated-Multiclass-Queue-Control_StochSys_2019/lean/Standard.lean
   Normalized LaTeX SHA-256: 30b3983eb7d4a79f5af1d20f8ec6d74589f52fe3dfbf9986ddb96cda68ced39c
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  classOneNum : Int
  classTwoNum : Int
  denom : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L24
-- Scope: Instantaneous control simplex for two classes. The coordinates use a common positive denominator, representing all rational two-class controls.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.classOneNum ∧
  0 ≤ x.classTwoNum ∧
  0 < x.denom

def row (x : Input) : Prop :=
  x.classOneNum + x.classTwoNum = x.denom

def pass : Input := { classOneNum := 1, classTwoNum := 2, denom := 3 }
def fail : Input := { classOneNum := 2, classTwoNum := 2, denom := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0467
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.classOneNum + x.classTwoNum) (x.denom)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0467

#print axioms Audit.P0467.checked
