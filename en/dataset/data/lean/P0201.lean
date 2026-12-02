import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Wildfire-Aware-Transmission-Switching_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: b76c9f57f0acee6bb915bbd43f6af7f4635aae758a8a8515ab3bf8889adae298
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  lower : Int
  upper : Int
  flow : Int
  switched : Int
  deriving Repr

end Contract

-- P0201
-- Source: L53
-- Scope: Switchable transmission line limits at one scenario-tree node. Signed integral flows, nonpositive lower and nonnegative upper ratings, binary activation.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.lower ≤ 0 ∧ 0 ≤ x.upper ∧ 0 ≤ x.switched ∧ x.switched ≤ 1

def row (x : Input) : Prop :=
  x.lower * x.switched ≤ x.flow ∧ x.flow ≤ x.upper * x.switched

def pass : Input :=
  { lower := -4, upper := 6, flow := -4, switched := 1 }

def fail : Input :=
  { lower := -4, upper := 6, flow := -1, switched := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0201
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.lower * x.switched) (x.flow)) ∧ (hasMargin (x.flow) (x.upper * x.switched))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0201

#print axioms Audit.P0201.checked
