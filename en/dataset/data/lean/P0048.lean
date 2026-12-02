import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Clustered-Customer-Vehicle-Routing_OR%EF%BC%88UTD-24%EF%BC%89_2014/lean/Standard.lean
   Normalized LaTeX SHA-256: dbabe02b19d3b1b5b060b421a3e05de65c51264339d1443105f80ea406e899e8
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  crossA : Nat
  crossB : Nat
  crossC : Nat
  deriving Repr

end Contract

-- P0048
-- Source: L25
-- Scope: Cluster cut (10), with three crossing customer-to-customer edges, all binary. Exactly two incident crossings are used. All remaining crossing edges, including depot edges, have zero use on this slice.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.crossA ≤ 1 ∧ x.crossB ≤ 1 ∧ x.crossC ≤ 1

def row (x : Input) : Prop :=
  x.crossA + x.crossB + x.crossC = 2

def pass : Input :=
  { crossA := 1, crossB := 1, crossC := 0 }

def fail : Input :=
  { crossA := 1, crossB := 1, crossC := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0048
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.crossA + x.crossB + x.crossC) (2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0048

#print axioms Audit.P0048.checked
