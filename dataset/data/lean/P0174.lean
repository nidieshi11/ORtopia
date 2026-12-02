import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Robot-And-Picker-Warehouse-Coordination_TS_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 6debe23551f0dff4f84ff49c293fc7bd3ae59554996afd5097100a68424adeb5
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  picked : Nat
  stock : Nat
  operated : Nat
  visited : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One robot, shelf and SKU. Whole-unit quantity is linked to the operation flag and inventory, and to the visit flag by the constraint at line 47.
-- Source: L46
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.operated ≤ 1 ∧ v.visited ≤ 1

def row (v : Input) : Prop :=
  v.operated ≤ v.picked ∧ v.picked ≤ v.stock * v.operated ∧ v.picked ≤ v.stock * v.visited

def pass : Input := ⟨3, 4, 1, 1⟩
def fail : Input := ⟨3, 4, 0, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0174
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (hasMargin (v.operated) (v.picked)) ∧ ((hasMargin (v.picked) (v.stock * v.operated)) ∧ (hasMargin (v.picked) (v.stock * v.visited)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0174

#print axioms Audit.P0174.checked
