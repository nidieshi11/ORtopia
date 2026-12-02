import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Security-Constrained-AC-Power-Dispatch_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 99f18a35b4f82fc3617a7f172dbd6f05754c4669a7318c444d03e08aa409a85f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  generated : Int
  demand : Int
  linePower : Int
  transformerPower : Int
  plusSlack : Int
  minusSlack : Int
  deriving Repr

end Contract

-- P0104
-- Source: L132
-- Scope: Active-power balance (2.1g) at one bus and state. Integer MW; generated, load and branch terms aggregate their specified sets, branch power is signed, imbalance slacks are nonnegative.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.plusSlack ∧ 0 ≤ x.minusSlack

def row (x : Input) : Prop :=
  x.generated - x.demand = x.linePower + x.transformerPower + x.plusSlack - x.minusSlack

def pass : Input :=
  { generated := 8, demand := 3, linePower := 4, transformerPower := 2, plusSlack := 1, minusSlack := 2 }

def fail : Input :=
  { generated := 8, demand := 3, linePower := 4, transformerPower := 2, plusSlack := 2, minusSlack := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0104
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.generated - x.demand) (x.linePower + x.transformerPower + x.plusSlack - x.minusSlack)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0104

#print axioms Audit.P0104.checked
