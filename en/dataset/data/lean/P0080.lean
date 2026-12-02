import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Flight-Precancellation-And-Aircraft-Recovery_TRB_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 26d40dbadb08095d84fadfd3b6175d6641b362882730ccb0c02792b189b68b1b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  routeCount : Nat
  preCancel : Nat
  recourseCancel : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One flight and scenario. Count selected recovery routes covering the leg and its binary advance and real-time cancellations.
-- Source: L49
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.preCancel ≤ 1 ∧ v.recourseCancel ≤ 1

def row (v : Input) : Prop :=
  v.routeCount + v.preCancel + v.recourseCancel = 1

def pass : Input := ⟨0, 1, 0⟩
def fail : Input := ⟨1, 1, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The only statuses are operated once, canceled in advance or canceled in recourse. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.routeCount = 1 ∧ v.preCancel = 0 ∧ v.recourseCancel = 0) ∨ (v.routeCount = 0 ∧ v.preCancel = 1 ∧ v.recourseCancel = 0) ∨ (v.routeCount = 0 ∧ v.preCancel = 0 ∧ v.recourseCancel = 1)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0080
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.routeCount + v.preCancel + v.recourseCancel) (1)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0080

#print axioms Audit.P0080.checked
