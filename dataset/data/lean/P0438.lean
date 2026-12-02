import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/AC-Grid-Contingency-Dispatch_OR%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: e79a0f92767033faa44f41e117a53182bbea3516deea1a5c0dda82b4cd0b3426
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  online : Nat
  p : Int
  q : Int
  pMin : Int
  pMax : Int
  qMin : Int
  qMax : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: For a generator in one contingency, check both active and reactive power on a signed integer grid. Online units obey their normal limits; outaged units produce zero on both channels.
-- Source: L76
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.online ≤ 1 ∧ v.pMin ≤ v.pMax ∧ v.qMin ≤ v.qMax

def row (v : Input) : Prop :=
  if v.online = 1 then v.pMin ≤ v.p ∧ v.p ≤ v.pMax ∧ v.qMin ≤ v.q ∧ v.q ≤ v.qMax else v.p = 0 ∧ v.q = 0

def pass : Input := ⟨0, 0, 0, 2, 9, -3, 3⟩
def fail : Input := ⟨0, 2, 0, 2, 9, -3, 3⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0438
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  if v.online = 1 then (hasMargin (v.pMin) (v.p)) ∧ ((hasMargin (v.p) (v.pMax)) ∧ ((hasMargin (v.qMin) (v.q)) ∧ (hasMargin (v.q) (v.qMax)))) else (balanced (v.p) (0)) ∧ (balanced (v.q) (0))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec, balanced_spec]

end Audit.P0438

#print axioms Audit.P0438.checked
