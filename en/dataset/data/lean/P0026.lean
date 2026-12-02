import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/AC-Transmission-Line-Switching_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 46bdfb66c7ff5d7f506cec6fd3e43d83da6aaf0399a6a64a10e2b7a20a43c59a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  angleI : Int
  angleJ : Int
  difference : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L38
-- Scope: Angle difference for one directed AC arc, in signed integer angle units.
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.difference = x.angleI - x.angleJ

def pass : Input := { angleI := 1, angleJ := 4, difference := -3 }
def fail : Input := { angleI := 1, angleJ := 4, difference := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0026
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.difference) (x.angleI - x.angleJ)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0026

#print axioms Audit.P0026.checked
