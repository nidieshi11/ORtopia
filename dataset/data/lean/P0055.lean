import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Ridesharing-With-Time-Priced-Charging_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: b955cb1361e515558f36a956d67ccbbe78db69ddc34d6c4d73f4e23fc9d023ac
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  charge : Nat
  slope : Nat
  time : Nat
  intercept : Nat
  bigM : Nat
  active : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Start-of-charge tariff linearization for one timeslot on nonnegative integral tariff parameters, time, charge and big M. Includes the zeroing bounds of line 79, simplified for a nonnegative charge.
-- Source: L74
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.active ≤ 1

def row (v : Input) : Prop :=
  v.slope * v.time + v.intercept ≤ v.charge + v.bigM * (1 - v.active) ∧ v.charge ≤ v.slope * v.time + v.intercept + v.bigM * (1 - v.active) ∧ v.charge ≤ v.bigM * v.active

def pass : Input := ⟨8, 2, 3, 2, 12, 1⟩
def fail : Input := ⟨7, 2, 3, 2, 12, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0055
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  (hasMargin (v.slope * v.time + v.intercept) (v.charge + v.bigM * (1 - v.active))) ∧ ((hasMargin (v.charge) (v.slope * v.time + v.intercept + v.bigM * (1 - v.active))) ∧ (hasMargin (v.charge) (v.bigM * v.active)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0055

#print axioms Audit.P0055.checked
