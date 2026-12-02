import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Wind-Storage-And-Thermal-Generation-Scheduling_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: d2c7f97bc2004fe9998f9efabe5a3937d055edce6d20cfcffd3cf36dcf065b3a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  current : Nat
  previous : Nat
  charging : Nat
  discharging : Nat
  deriving Repr

end Contract

-- P0167
-- Source: L77
-- Scope: One storage state transition at a one-unit step with charge efficiency 1/2 and discharge efficiency 1/2. All energies and powers on the integer slice; multiply the energy equation by two.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  2 * x.current + 4 * x.discharging = 2 * x.previous + x.charging

def pass : Input :=
  { current := 5, previous := 7, charging := 0, discharging := 1 }

def fail : Input :=
  { current := 6, previous := 7, charging := 0, discharging := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0167
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (2 * x.current + 4 * x.discharging) (2 * x.previous + x.charging)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0167

#print axioms Audit.P0167.checked
