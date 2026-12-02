import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Privacy-Preserving-Dynamic-Personalized-Pricing_MS%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: a748202e20bce8317582396c73dead31bbe283edfa4657009631352cce61c71d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  feature : Int
  denom : Int
  lowerSum : Int
  updated : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L159
-- Scope: Unperturbed covariance-tree update for a scalar feature u/d at a single update before clearing lower nodes. Two accumulated sums are in units of 1/d². Noise and the published release are separate stages.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.denom ∧ -x.denom ≤ x.feature ∧ x.feature ≤ x.denom ∧ 0 ≤ x.lowerSum ∧ 0 ≤ x.updated

def row (x : Input) : Prop :=
  x.updated = x.feature * x.feature + x.lowerSum

def pass : Input := { feature := 3, denom := 4, lowerSum := 7, updated := 16 }
def fail : Input := { feature := 3, denom := 4, lowerSum := 7, updated := 10 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0498
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.updated) (x.feature * x.feature + x.lowerSum)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0498

#print axioms Audit.P0498.checked
