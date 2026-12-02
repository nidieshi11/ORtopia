import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Trip-Scheduling_TRC_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: d31d8e82df8d61a1ba34cba7d4f39a3dddde1c92e86a68009ece2be348d5f178
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  energyA : Nat
  energyB : Nat
  usesA : Nat
  usesB : Nat
  allowance : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Energy budget for one bus with two nonzero arc energy contributions and integral nonnegative energy amounts. The indicators select its arcs.
-- Source: L32
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.usesA ≤ 1 ∧ v.usesB ≤ 1

def row (v : Input) : Prop :=
  v.energyA * v.usesA + v.energyB * v.usesB ≤ v.allowance

def pass : Input := ⟨4, 7, 1, 1, 11⟩
def fail : Input := ⟨4, 7, 1, 1, 10⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0274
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
  hasMargin (v.energyA * v.usesA + v.energyB * v.usesB) (v.allowance)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0274

#print axioms Audit.P0274.checked
