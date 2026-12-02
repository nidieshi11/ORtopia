import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Martingale-Demand-Inventory-Replenishment_MOR_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 3efae4280f0bbcb8d111f253a804551bc9ebbb64cfed1d9824b909fdb6849044
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stock : Nat
  demand : Nat
  backlogCost : Nat
  reported : Nat
  deriving Repr

end Contract

-- P0457
-- Source: L68
-- Scope: Single-period holding and backlog cost on the integer slice. Natural subtraction computes the two positive parts and the holding coefficient is one.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.backlogCost

def row (x : Input) : Prop :=
  x.reported = x.backlogCost * (x.demand - x.stock) + (x.stock - x.demand)

def pass : Input :=
  { stock := 2, demand := 5, backlogCost := 3, reported := 9 }

def fail : Input :=
  { stock := 2, demand := 5, backlogCost := 3, reported := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0457
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.reported) (x.backlogCost * (x.demand - x.stock) + (x.stock - x.demand))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0457

#print axioms Audit.P0457.checked
