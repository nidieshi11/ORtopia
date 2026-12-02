import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Transit-Disruption-Passenger-Rerouting_TRB_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: d1567064843a9871f473f201e028e247353caaec12823ba6eed0ced391eff313
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  routeOnePct : Nat
  routeTwoPct : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Route share simplex for a single period and OD pair with two route alternatives, represented exactly in hundredths.
-- Source: L52
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.routeOnePct ≤ 100 ∧ v.routeTwoPct ≤ 100

def row (v : Input) : Prop :=
  v.routeOnePct + v.routeTwoPct = 100

def pass : Input := ⟨35, 65⟩
def fail : Input := ⟨35, 64⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The second percentage is the remainder after the first. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.routeTwoPct = 100 - v.routeOnePct) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0077
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.routeOnePct + v.routeTwoPct) (100)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0077

#print axioms Audit.P0077.checked
