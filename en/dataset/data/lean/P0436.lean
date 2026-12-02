import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Distribution-Grid-Storage-And-Recovery_IJOC%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 55231f570b05983220dde89d61e7fbb3dad3236376f109b296adfdc67e131b70
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  upstream : Int
  downstream : Int
  resistance : Int
  reactance : Int
  activePower : Int
  reactivePower : Int
  deriving Repr

end Contract

-- P0436
-- Source: L20
-- Scope: One branch voltage drop in a period, for signed integral power flows and integral resistance, reactance and voltage variables in the model's units.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.resistance ∧ 0 ≤ x.reactance ∧ 0 ≤ x.upstream ∧ 0 ≤ x.downstream

def row (x : Input) : Prop :=
  x.downstream = x.upstream - 2 * (x.resistance * x.activePower + x.reactance * x.reactivePower)

def pass : Input :=
  { upstream := 10, downstream := 6, resistance := 2, reactance := 1, activePower := 2, reactivePower := -2 }

def fail : Input :=
  { upstream := 10, downstream := 7, resistance := 2, reactance := 1, activePower := 2, reactivePower := -2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0436
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.downstream) (x.upstream - 2 * (x.resistance * x.activePower + x.reactance * x.reactivePower))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0436

#print axioms Audit.P0436.checked
