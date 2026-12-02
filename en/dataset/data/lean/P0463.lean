import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Chance-Constrained-Two-Echelon-Delivery_TS_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 5c9c5d63f66521fb7f06a3f59f276370abd3a6814231efb3b7d38d640801ae1a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  incidenceA : Nat
  incidenceB : Nat
  chosenA : Nat
  chosenB : Nat
  deriving Repr

end Contract

-- P0463
-- Source: L8
-- Scope: Master coverage equality (2), one customer and two tour-trees. Binary incidence and selection keep an unserved customer and a doubly served customer distinguishable.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.incidenceA ≤ 1 ∧ x.incidenceB ≤ 1 ∧ x.chosenA ≤ 1 ∧ x.chosenB ≤ 1

def row (x : Input) : Prop :=
  x.incidenceA * x.chosenA + x.incidenceB * x.chosenB = 1

def pass : Input :=
  { incidenceA := 1, incidenceB := 1, chosenA := 1, chosenB := 0 }

def fail : Input :=
  { incidenceA := 1, incidenceB := 1, chosenA := 1, chosenB := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0463
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.incidenceA * x.chosenA + x.incidenceB * x.chosenB) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0463

#print axioms Audit.P0463.checked
