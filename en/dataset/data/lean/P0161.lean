import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Shared-Urban-Air-Mobility-Scheduling_TRE_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 69891fb1487121b490fcb43596c2f2e629ad2e1bb7dc14ec31c8415f6c56b373
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  charge : Nat
  usage : Nat
  current : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One aircraft and flight slot, using whole energy units. Consumption is the aggregate over selected arcs in that slot.
-- Source: L30
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.current + v.usage = v.previous + v.charge

def pass : Input := ⟨9, 2, 4, 7⟩
def fail : Input := ⟨9, 2, 4, 6⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The energy used fits the pre-flight charge, and the residual is the next state. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.usage ≤ v.previous + v.charge ∧ v.current = v.previous + v.charge - v.usage) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0161
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.current + v.usage) (v.previous + v.charge)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0161

#print axioms Audit.P0161.checked
