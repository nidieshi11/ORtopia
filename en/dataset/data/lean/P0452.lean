import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Home-Care-Referral-And-Visit-Scheduling_TS_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: f9964a3b82cb1f0e212755df02a80b381be268585ed1a17fc9409108d53461f1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  discountNum : Int
  discountDen : Int
  massNum : Int
  massDen : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L15
-- Scope: Discounted occupation normalization (20b). Total occupation mass and the discount use positive rational denominators; massNum already aggregates all state-action pairs.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.discountNum ∧
  0 < x.discountDen ∧
  0 ≤ x.massNum ∧
  0 < x.massDen ∧
  0 < x.discountNum ∧ x.discountNum < x.discountDen

def row (x : Input) : Prop :=
  (x.discountDen - x.discountNum) * x.massNum = x.discountDen * x.massDen

def pass : Input := { discountNum := 2, discountDen := 3, massNum := 3, massDen := 1 }
def fail : Input := { discountNum := 2, discountDen := 3, massNum := 2, massDen := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0452
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced ((x.discountDen - x.discountNum) * x.massNum) (x.discountDen * x.massDen)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0452

#print axioms Audit.P0452.checked
