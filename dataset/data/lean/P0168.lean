import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Adaptive-Unit-Commitment-Under-Uncertain-Demand_OR%EF%BC%88UTD-24%EF%BC%89_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: c7b523e2330e8ff377a0e1db52aadb88ec18052dd3030960f82835fac8c80403
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  current : Int
  prior : Int
  startup : Int
  shutdown : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L99
-- Scope: Unit commitment transition at a generator and time t, including the previous commitment, startup and shutdown flags.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.current = 0 ∨ x.current = 1) ∧
  (x.prior = 0 ∨ x.prior = 1) ∧
  (x.startup = 0 ∨ x.startup = 1) ∧
  (x.shutdown = 0 ∨ x.shutdown = 1)

def row (x : Input) : Prop :=
  x.current - x.prior = x.startup - x.shutdown

def pass : Input := { current := 0, prior := 1, startup := 0, shutdown := 1 }
def fail : Input := { current := 0, prior := 1, startup := 1, shutdown := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0168
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.current - x.prior) (x.startup - x.shutdown)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0168

#print axioms Audit.P0168.checked
