import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Gas-Network-Flow-Planning_IJOC%EF%BC%88UTD-24%EF%BC%89_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: cdd18df4affe62a2567e19854a2d85b763b8b81d39cc77b5bff6bf2a058a2a12
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  outflow : Int
  inflow : Int
  injection : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L56
-- Scope: Signed gas-flow balance at one supply node with one incoming and one outgoing arc. Use signed integer arc flows and a nonnegative supply injection.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.injection

def row (x : Input) : Prop :=
  x.outflow - x.inflow = x.injection

def pass : Input := { outflow := 6, inflow := 2, injection := 4 }
def fail : Input := { outflow := 6, inflow := 2, injection := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0213
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.outflow - x.inflow) (x.injection)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0213

#print axioms Audit.P0213.checked
