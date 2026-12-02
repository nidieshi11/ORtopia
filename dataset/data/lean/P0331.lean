import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Locker-Delivery-With-Occasional-Couriers_TRE_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 511a5a8b76efc6d00c3f5ecd51fe46b338ddc482713b3f77e58a0050961024d0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  direct : Int
  occasional : Int
  lockerFleet : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L33
-- Scope: Exactly one service option for a direct-delivery customer (2), with one eligible occasional courier and one locker fleet. The three flags follow the source order.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.direct = 0 ∨ x.direct = 1) ∧
  (x.occasional = 0 ∨ x.occasional = 1) ∧
  (x.lockerFleet = 0 ∨ x.lockerFleet = 1)

def row (x : Input) : Prop :=
  x.direct + x.occasional + x.lockerFleet = 1

def pass : Input := { direct := 0, occasional := 1, lockerFleet := 0 }
def fail : Input := { direct := 1, occasional := 1, lockerFleet := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0331
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.direct + x.occasional + x.lockerFleet) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0331

#print axioms Audit.P0331.checked
