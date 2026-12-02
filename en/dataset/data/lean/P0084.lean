import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Risk-Aware-Vehicle-Routing_MSOM%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: a07a0d1026f3d6f38eb4d48a04dac86490a899de86d2d5400cd4e98155dabe25
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  exposure : Int
  positivePart : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Positive-part graph equality at one dummy destination and risk component; w is a signed integer and u is nonnegative integral.
-- Source: L118
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.positivePart

def row (v : Input) : Prop :=
  v.positivePart = max v.exposure 0

def pass : Input := ⟨-3, 0⟩
def fail : Input := ⟨-3, 3⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Use the two branches of the positive-part graph. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.exposure ≤ 0 ∧ v.positivePart = 0) ∨ (0 ≤ v.exposure ∧ v.positivePart = v.exposure)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0084
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.positivePart) (max v.exposure 0)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0084

#print axioms Audit.P0084.checked
