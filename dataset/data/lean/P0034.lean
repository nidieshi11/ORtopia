import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Green-Hydrogen-Refueling-Infrastructure_MSOM%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: e6ac1e19706b4590ee38c550456f1cb710e21a132456b44b72c960a0ac884bc0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  susceptance : Int
  originAngle : Int
  destinationAngle : Int
  power : Int
  deriving Repr

end Contract

-- P0034
-- Source: L157
-- Scope: DC branch power flow at one oriented line. Angle, flow and susceptance are sampled on the signed integer lattice.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.power = x.susceptance * (x.originAngle - x.destinationAngle)

def pass : Input :=
  { susceptance := 2, originAngle := 1, destinationAngle := 3, power := -4 }

def fail : Input :=
  { susceptance := 2, originAngle := 1, destinationAngle := 3, power := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0034
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.power) (x.susceptance * (x.originAngle - x.destinationAngle))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0034

#print axioms Audit.P0034.checked
