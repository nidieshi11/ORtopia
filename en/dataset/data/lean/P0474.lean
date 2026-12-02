import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Manufacturer-Sales-Agency-With-Asymmetric-Information_MSOM%EF%BC%88UTD-24%EF%BC%89_2014/lean/Standard.lean
   Normalized LaTeX SHA-256: 4aa1cc2f2481087eea1ff07755183826f6d8fd6a8e0ab3f809ebe1108699d1b6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  order : Int
  commission : Int
  salary : Int
  payment : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L46
-- Scope: Payment received under the one linear contract chosen by a reported signal. Order size and commission are nonnegative whole units, while base salary and the resulting transfer may be signed.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.order ∧ 0 ≤ x.commission

def row (x : Input) : Prop :=
  x.payment = x.commission * x.order + x.salary

def pass : Input := { order := 4, commission := 3, salary := -2, payment := 10 }
def fail : Input := { order := 4, commission := 3, salary := -2, payment := 11 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0474
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.payment) (x.commission * x.order + x.salary)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0474

#print axioms Audit.P0474.checked
