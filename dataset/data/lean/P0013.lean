import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Electricity-Market-Generation-And-Storage_IJOC%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 9b3e66e3314a6144a50e5ef7d62bd46762d4f062de6b52da0b2698707df4ab10
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  prevOn : Nat
  nowOn : Nat
  startup : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Startup indicator at one scenario-tree transition, combining the lower bound with the upper bounds at lines 68 and 75. Three binary decisions.
-- Source: L61
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.prevOn ≤ 1 ∧ v.nowOn ≤ 1 ∧ v.startup ≤ 1

def row (v : Input) : Prop :=
  v.nowOn ≤ v.prevOn + v.startup ∧ v.startup ≤ v.nowOn ∧ v.startup + v.prevOn ≤ 1

def pass : Input := ⟨0, 1, 1⟩
def fail : Input := ⟨1, 1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. A startup occurs exactly at an off-to-on transition. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.startup = 1 ↔ v.prevOn = 0 ∧ v.nowOn = 1)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0013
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
  (hasMargin (v.nowOn) (v.prevOn + v.startup)) ∧ ((hasMargin (v.startup) (v.nowOn)) ∧ (hasMargin (v.startup + v.prevOn) (1)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0013

#print axioms Audit.P0013.checked
