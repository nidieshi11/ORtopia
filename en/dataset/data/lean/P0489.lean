import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Inventory-Management-With-Periodic-And-Controlled-Resets_MSOM%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 89a8ad4043ca3da94e5b0f5717b7c7580c2c08c19c3f876e5374ba6f781e74be
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  stock : Int
  reset : Int
  kept : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L22
-- Scope: Controlled reset of the opening inventory (8). The binary reset removes all existing stock before ordering. The recorded retained quantity uses the same nonnegative unit.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.stock ∧ 0 ≤ x.kept ∧ (x.reset = 0 ∨ x.reset = 1)

def row (x : Input) : Prop :=
  x.kept = x.stock * (1 - x.reset)

def pass : Input := { stock := 7, reset := 1, kept := 0 }
def fail : Input := { stock := 7, reset := 1, kept := 7 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0489
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.kept) (x.stock * (1 - x.reset))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0489

#print axioms Audit.P0489.checked
