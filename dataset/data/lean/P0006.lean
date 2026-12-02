import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/02_industrial_production_scheduling/Uncertain-Supply-Demand-Production-Planning_IJOC%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 093af87ef5df5929fc7e762841eaeea4afd6a9ccfa581f4266abab9c37a535f7
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  fullPrice : Int
  discount : Int
  inventory : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L98
-- Scope: Sale balance (22i) for one product, distribution and supply scenario, on nonnegative integer quantities.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.fullPrice ∧
  0 ≤ x.discount ∧
  0 ≤ x.inventory

def row (x : Input) : Prop :=
  x.fullPrice + x.discount = x.inventory

def pass : Input := { fullPrice := 4, discount := 3, inventory := 7 }
def fail : Input := { fullPrice := 4, discount := 3, inventory := 8 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0006
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.fullPrice + x.discount) (x.inventory)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0006

#print axioms Audit.P0006.checked
