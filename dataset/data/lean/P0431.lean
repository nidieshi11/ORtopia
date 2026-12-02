import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Risk-Sensitive-Clinic-Appointments_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 4aab5bda7d36eeaf236fb6c7d3aca8b50c6ef2fc8b36bac5022d01dbfe698f0f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  pos1TypeA : Nat
  pos1TypeB : Nat
  pos2TypeA : Nat
  pos2TypeB : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: The full sequencing assignment block with two positions and two types, each with quota one. Check every row and column sum on this 2-by-2 binary matrix.
-- Source: L40
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.pos1TypeA ≤ 1 ∧ v.pos1TypeB ≤ 1 ∧ v.pos2TypeA ≤ 1 ∧ v.pos2TypeB ≤ 1

def row (v : Input) : Prop :=
  v.pos1TypeA + v.pos1TypeB = 1 ∧ v.pos2TypeA + v.pos2TypeB = 1 ∧ v.pos1TypeA + v.pos2TypeA = 1 ∧ v.pos1TypeB + v.pos2TypeB = 1

def pass : Input := ⟨1, 0, 0, 1⟩
def fail : Input := ⟨1, 0, 1, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The two valid schedules are precisely the two permutations. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.pos1TypeA = 1 ∧ v.pos1TypeB = 0 ∧ v.pos2TypeA = 0 ∧ v.pos2TypeB = 1) ∨ (v.pos1TypeA = 0 ∧ v.pos1TypeB = 1 ∧ v.pos2TypeA = 1 ∧ v.pos2TypeB = 0)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0431
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (balanced (v.pos1TypeA + v.pos1TypeB) (1)) ∧ ((balanced (v.pos2TypeA + v.pos2TypeB) (1)) ∧ ((balanced (v.pos1TypeA + v.pos2TypeA) (1)) ∧ (balanced (v.pos1TypeB + v.pos2TypeB) (1))))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0431

#print axioms Audit.P0431.checked
