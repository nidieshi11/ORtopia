import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Power-Dispatch-With-Outage-Recourse_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 7677d9c9bfde87eb4a8ed3d41d3762f6b31f8200ea3f91fd2a0639a38e19d4db
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  secondQuarterUnits : Nat
  thirdQuarterUnits : Nat
  shedQuarterUnits : Nat
  deriving Repr

end Contract

-- P0210
-- Source: L33
-- Scope: First contingency balance with failed generator one fixed at zero, remaining generation and nonnegative unmet demand measured in quarters of system demand. Residual generator capacity is 1/4.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.secondQuarterUnits ≤ 4 ∧ x.thirdQuarterUnits ≤ 1

def row (x : Input) : Prop :=
  x.secondQuarterUnits + x.thirdQuarterUnits + x.shedQuarterUnits = 4

def pass : Input :=
  { secondQuarterUnits := 2, thirdQuarterUnits := 1, shedQuarterUnits := 1 }

def fail : Input :=
  { secondQuarterUnits := 2, thirdQuarterUnits := 1, shedQuarterUnits := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0210
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.secondQuarterUnits + x.thirdQuarterUnits + x.shedQuarterUnits) (4)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0210

#print axioms Audit.P0210.checked
