import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Storage-Charging-And-Generation-Scheduling_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: b67f31fee2bd76d917a212cedba8dc3693f94204afa65f31530c07a6990962ea
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  stored : Nat
  charging : Nat
  generation : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One storage transition with alpha=4/5 and beta=5/4. Whole-number state, charging and generation quantities; the equation is cleared of denominators.
-- Source: L41
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  20 * v.stored + 25 * v.generation = 20 * v.previous + 16 * v.charging

def pass : Input := ⟨8, 12, 5, 0⟩
def fail : Input := ⟨8, 13, 5, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Express the same storage law in units of twentieths, isolating the change of state on signed integers. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (20 * ((v.stored : Int) - (v.previous : Int)) = 16 * (v.charging : Int) - 25 * (v.generation : Int)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0062
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (20 * v.stored + 25 * v.generation) (20 * v.previous + 16 * v.charging)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0062

#print axioms Audit.P0062.checked
