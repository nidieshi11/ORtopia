import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Metro-Scheduling-With-Energy-Storage_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: b2a3ff7f22734a04af63eb1ddaed336ab017d6afb6f521627f2eca452d802a72
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  onboard : Nat
  alighting : Nat
  waiting : Nat
  boarding : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One train at one station, with integer-valued passenger flows and capacity 1200. Boarding equals the smaller of waiting demand and seats available after alighting.
-- Source: L37
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.onboard ≤ 1200 ∧ v.alighting ≤ v.onboard

def row (v : Input) : Prop :=
  v.boarding = min v.waiting (1200 - v.onboard + v.alighting)

def pass : Input := ⟨1195, 2, 11, 7⟩
def fail : Input := ⟨1195, 2, 11, 8⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0360
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.boarding) (min v.waiting (1200 - v.onboard + v.alighting))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0360

#print axioms Audit.P0360.checked
