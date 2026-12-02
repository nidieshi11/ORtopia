import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Resilient-Power-And-Communication-Expansion_IJOC%EF%BC%88UTD-24%EF%BC%89_2020/lean/Standard.lean
   Normalized LaTeX SHA-256: 8a1a01c07ed9b6ac9e21525d9cb376a2ee4c457fde856312a2a00e796806c917
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  activeI : Int
  activeJ : Int
  reactiveI : Int
  reactiveJ : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Active and reactive lossless power balance across the two ends of one physical line, for one scenario and phase, on a signed integer grid.
-- Source: L120
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.activeI + v.activeJ = 0 ∧ v.reactiveI + v.reactiveJ = 0

def pass : Input := ⟨7, -7, -2, 2⟩
def fail : Input := ⟨7, -7, -2, -2⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Read the measurements at one line end as the negatives of the other end. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.activeJ = -v.activeI ∧ v.reactiveJ = -v.reactiveI) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0165
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (balanced (v.activeI + v.activeJ) (0)) ∧ (balanced (v.reactiveI + v.reactiveJ) (0))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0165

#print axioms Audit.P0165.checked
