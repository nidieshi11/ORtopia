import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Delivery-Route-Selection_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 3d8cfc2fe1700076f3070b69989228ab179b070cd68595099ad22dd66014347d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  visitsA : Int
  visitsB : Int
  selectedA : Int
  selectedB : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L27
-- Scope: Customer coverage with two candidate routes. The incidence flags are fixed data and the other two flags are route selections.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.visitsA = 0 ∨ x.visitsA = 1) ∧
  (x.visitsB = 0 ∨ x.visitsB = 1) ∧
  (x.selectedA = 0 ∨ x.selectedA = 1) ∧
  (x.selectedB = 0 ∨ x.selectedB = 1)

def row (x : Input) : Prop :=
  x.visitsA * x.selectedA + x.visitsB * x.selectedB = 1

def pass : Input := { visitsA := 1, visitsB := 0, selectedA := 1, selectedB := 1 }
def fail : Input := { visitsA := 1, visitsB := 1, selectedA := 1, selectedB := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0433
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.visitsA * x.selectedA + x.visitsB * x.selectedB) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0433

#print axioms Audit.P0433.checked
