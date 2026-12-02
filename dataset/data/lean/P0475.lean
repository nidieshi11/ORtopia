import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Multi-Manufacturer-And-Retailer-Supply-Chain-Competition_OR%EF%BC%88UTD-24%EF%BC%89_2011/lean/Standard.lean
   Normalized LaTeX SHA-256: 13ce62ad20afbf73c5bfb56c798eeedc145d78a34150df27963968c3085c599a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  makeA : Int
  makeB : Int
  retailA : Int
  retailB : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L11
-- Scope: Market clearing (11) for one product coordinate, two manufacturers and two retailers, with nonnegative quantities in integer units. This checks the balance inside the manufacturer MPEC.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.makeA ∧ 0 ≤ x.makeB ∧ 0 ≤ x.retailA ∧ 0 ≤ x.retailB

def row (x : Input) : Prop :=
  x.makeA + x.makeB = x.retailA + x.retailB

def pass : Input := { makeA := 2, makeB := 5, retailA := 4, retailB := 3 }
def fail : Input := { makeA := 2, makeB := 5, retailA := 3, retailB := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0475
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.makeA + x.makeB) (x.retailA + x.retailB)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0475

#print axioms Audit.P0475.checked
