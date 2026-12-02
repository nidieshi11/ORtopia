import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Green-Berth-And-Crane-Scheduling_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 67feb462f366611cea343c227aa6b7e06b44992cf4ba28969fcf16fde8ea7f44
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  startHour : Nat
  endHour : Nat
  tariffHour : Nat
  connected : Nat
  shoreHours : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One ship, one tariff block comprising one hour start, and shore-power-compatible ship and berth. Count the hour only when connected and its start is in the half-open berthing interval.
-- Source: L69
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.startHour ≤ v.endHour ∧ v.connected ≤ 1

def row (v : Input) : Prop :=
  v.shoreHours = (if v.startHour ≤ v.tariffHour ∧ v.tariffHour < v.endHour then v.connected else 0)

def pass : Input := ⟨3, 6, 5, 1, 1⟩
def fail : Input := ⟨3, 6, 6, 1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0204
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.shoreHours) ((if v.startHour ≤ v.tariffHour ∧ v.tariffHour < v.endHour then v.connected else 0))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0204

#print axioms Audit.P0204.checked
