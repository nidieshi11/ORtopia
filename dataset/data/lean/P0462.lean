import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Fair-Vehicle-Routing-With-Partial-Deliveries_TS_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: f3f15dae8c95111ebae8a87e09d17e8d0e9bfcd8ba77874ca26ddd1702ca91e1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  visitsA : Nat
  visitsB : Nat
  selectsA : Nat
  selectsB : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One customer and two routes from the feasible route set. Route incidence and selection are binary; enforce exact cover, irrespective of the other customers.
-- Source: L8
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.visitsA ≤ 1 ∧ v.visitsB ≤ 1 ∧ v.selectsA ≤ 1 ∧ v.selectsB ≤ 1

def row (v : Input) : Prop :=
  v.visitsA * v.selectsA + v.visitsB * v.selectsB = 1

def pass : Input := ⟨1, 1, 0, 1⟩
def fail : Input := ⟨1, 1, 1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0462
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.visitsA * v.selectsA + v.visitsB * v.selectsB) (1)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0462

#print axioms Audit.P0462.checked
