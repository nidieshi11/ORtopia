import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Energy-Efficient-Electric-Fleet-Routing_TRE_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 6ee7a57a73f31ef7d64be709210ba88dd5e293980416e499e36c21b9abf821bb
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  active : Int
  originCharge : Int
  consumed : Int
  added : Int
  destCharge : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L46
-- Scope: Conditional battery update (6) at one vehicle arc, with nonnegative integer energy quantities and binary arc use.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.active = 0 ∨ x.active = 1) ∧
  0 ≤ x.originCharge ∧
  0 ≤ x.consumed ∧
  0 ≤ x.added ∧
  0 ≤ x.destCharge

def row (x : Input) : Prop :=
  x.active = 1 → x.destCharge = x.originCharge - x.consumed + x.added

def pass : Input := { active := 1, originCharge := 7, consumed := 4, added := 2, destCharge := 5 }
def fail : Input := { active := 1, originCharge := 7, consumed := 4, added := 2, destCharge := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0160
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  x.active = 1 → (balanced (x.destCharge) (x.originCharge - x.consumed + x.added))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0160

#print axioms Audit.P0160.checked
