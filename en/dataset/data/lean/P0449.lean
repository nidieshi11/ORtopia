import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Freight-Dispatch-Repositioning-And-Emergency-Outsourcing_OR%EF%BC%88UTD-24%EF%BC%89_2007/lean/Standard.lean
   Normalized LaTeX SHA-256: 1b0c08a4228847b074536e74024c32d2c5e5f4a2c86082510142dc183e2e984a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  dispatchFirst : Int
  dispatchSecond : Int
  startingResources : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L18
-- Scope: Dispatch conservation (12) at one origin and period, with two available destination/service choices. Dispatch counts and starting resources are nonnegative integers.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.dispatchFirst ∧
  0 ≤ x.dispatchSecond ∧
  0 ≤ x.startingResources

def row (x : Input) : Prop :=
  x.dispatchFirst + x.dispatchSecond = x.startingResources

def pass : Input := { dispatchFirst := 2, dispatchSecond := 1, startingResources := 3 }
def fail : Input := { dispatchFirst := 2, dispatchSecond := 1, startingResources := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0449
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.dispatchFirst + x.dispatchSecond) (x.startingResources)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0449

#print axioms Audit.P0449.checked
