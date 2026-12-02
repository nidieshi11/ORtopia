import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/04_urban_rail_transit/Passenger-Demand-Rail-Timetabling_TRB_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 47afd6a5313415ca9295bcb109c2dd07b3ee9e65323908fc560f38f37ed16986
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  departure : Nat
  horizon : Nat
  minGap : Nat
  maxGap : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Two consecutive active departures on one line after the first service, in increasing integer slots on a fixed timetable horizon. Bound their separation by both headways.
-- Source: L31
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.previous ∧ v.previous < v.departure ∧ v.departure ≤ v.horizon ∧ v.minGap ≤ v.maxGap

def row (v : Input) : Prop :=
  v.previous + v.minGap ≤ v.departure ∧ v.departure ≤ v.previous + v.maxGap

def pass : Input := ⟨4, 9, 20, 3, 5⟩
def fail : Input := ⟨4, 10, 20, 3, 5⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. The elapsed departure gap is directly bounded by the minimum and maximum. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.minGap ≤ v.departure - v.previous ∧ v.departure - v.previous ≤ v.maxGap) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0412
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
  (hasMargin (v.previous + v.minGap) (v.departure)) ∧ (hasMargin (v.departure) (v.previous + v.maxGap))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0412

#print axioms Audit.P0412.checked
