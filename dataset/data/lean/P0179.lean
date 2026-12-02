import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Aircraft-Recovery-With-Cruise-Speed-Control_OR%EF%BC%88UTD-24%EF%BC%89_2014/lean/Standard.lean
   Normalized LaTeX SHA-256: 21ded56ca4b5ed0d4d6ef70ad793a56ab4b996db1a527e1ada3dc738c5e830a7
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arrivalDeviation : Int
  delay : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: A single flight's delay graph, with signed integral arrival deviation and nonnegative realized delay in the same time units.
-- Source: L63
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.delay

def row (v : Input) : Prop :=
  v.delay = max v.arrivalDeviation 0

def pass : Input := ⟨-3, 0⟩
def fail : Input := ⟨-3, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0179
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.delay) (max v.arrivalDeviation 0)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0179

#print axioms Audit.P0179.checked
