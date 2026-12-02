import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Robot-Van-Parcel-Allocation_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: fc9a5f7b30f8984312abadb012993d238c4540b0bfa87282d5e52bd4d449e9cb
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  weight : Nat
  limitWeight : Nat
  size : Nat
  limitSize : Nat
  van : Nat
  robot : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One parcel with fixed delivery zone and one eligible robot. The binary van and robot choices are exclusive; excess weight or size forces van service. Dimensions are whole units.
-- Source: L18
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.van ≤ 1 ∧ v.robot ≤ 1

def row (v : Input) : Prop :=
  v.van + v.robot = 1 ∧ ((v.limitWeight < v.weight ∨ v.limitSize < v.size) → v.van = 1)

def pass : Input := ⟨10, 10, 5, 5, 0, 1⟩
def fail : Input := ⟨11, 10, 5, 5, 0, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0347
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (balanced (v.van + v.robot) (1)) ∧ ((v.limitWeight < v.weight ∨ v.limitSize < v.size) → v.van = 1)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0347

#print axioms Audit.P0347.checked
