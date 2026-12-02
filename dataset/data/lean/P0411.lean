import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Air-Cargo-Path-Allocation_TRB_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 0cd8d179994ec691564453c06d1522547da3bcf43884437a5d2c007e1bb68ab9
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  pathA : Int
  pathB : Int
  offloaded : Int
  demand : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L30
-- Scope: Booking demand split at one booking with two available paths. Path allocations and offloaded volume are specialized to positive integer amounts.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.pathA ∧
  0 < x.pathB ∧
  0 < x.offloaded ∧
  0 < x.demand

def row (x : Input) : Prop :=
  x.pathA + x.pathB + x.offloaded = x.demand

def pass : Input := { pathA := 3, pathB := 2, offloaded := 1, demand := 6 }
def fail : Input := { pathA := 3, pathB := 2, offloaded := 2, demand := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0411
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.pathA + x.pathB + x.offloaded) (x.demand)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0411

#print axioms Audit.P0411.checked
