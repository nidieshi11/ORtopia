import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Drinking-Water-Pump-Scheduling_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 046f34d4103f2eb0ca7b1f9e0bbeeb5690ccc008612be4af70b393e9582f4f19
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  before : Int
  after : Int
  stepLength : Int
  injected : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L83
-- Scope: One tank and time step in (3). Net injection may have either sign; volume, duration and injection are specialized to integer units.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.before ∧
  0 ≤ x.after ∧
  0 < x.stepLength

def row (x : Input) : Prop :=
  x.after = x.before - x.stepLength * x.injected

def pass : Input := { before := 4, after := 10, stepLength := 2, injected := -3 }
def fail : Input := { before := 4, after := 2, stepLength := 2, injected := -3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0208
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.after) (x.before - x.stepLength * x.injected)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0208

#print axioms Audit.P0208.checked
