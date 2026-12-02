import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/10_emergency_response/Hurricane-Relief-Supply-Planning_MSOM%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: f11ad176458c36b1b1d52cf8de6f709ff23fe6ba1a12f28e841869c361640102
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  parentStock : Int
  dispatched : Int
  produced : Int
  childStock : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L112
-- Scope: Child-node inventory (10b) at one facility in integer units. Dispatched is the sum of its deliveries to all demand points.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.parentStock ∧
  0 ≤ x.dispatched ∧
  0 ≤ x.produced ∧
  0 ≤ x.childStock

def row (x : Input) : Prop :=
  x.childStock = x.parentStock - x.dispatched + x.produced

def pass : Input := { parentStock := 7, dispatched := 5, produced := 4, childStock := 6 }
def fail : Input := { parentStock := 7, dispatched := 5, produced := 4, childStock := 7 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0009
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.childStock) (x.parentStock - x.dispatched + x.produced)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0009

#print axioms Audit.P0009.checked
