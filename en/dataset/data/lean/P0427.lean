import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Representative-Scenario-Selection_MSOM%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: f011987b3c4b840019d6bd439d2a052f37041750422258252cc4ef31e77fdf26
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  sample : Int
  reprA : Int
  reprB : Int
  weightA : Int
  weightB : Int
  scale : Int
  costNumerator : Int
  deriving Repr

end Contract

-- P0427
-- Source: L14
-- Scope: Squared-distance objective with one group, one sample, two representatives and one coordinate. Integer nonnegative coordinates and fractional assignment weights on a common grid; cost numerator uses that same denominator.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.sample ∧ 0 ≤ x.reprA ∧ 0 ≤ x.reprB ∧ 0 ≤ x.weightA ∧ 0 ≤ x.weightB ∧ x.weightA + x.weightB = x.scale ∧ 0 < x.scale

def row (x : Input) : Prop :=
  x.costNumerator = x.weightA * (x.reprA - x.sample) ^ 2 + x.weightB * (x.reprB - x.sample) ^ 2

def pass : Input :=
  { sample := 3, reprA := 1, reprB := 4, weightA := 1, weightB := 2, scale := 3, costNumerator := 6 }

def fail : Input :=
  { sample := 3, reprA := 1, reprB := 4, weightA := 1, weightB := 2, scale := 3, costNumerator := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0427
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.costNumerator) (x.weightA * (x.reprA - x.sample) ^ 2 + x.weightB * (x.reprB - x.sample) ^ 2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0427

#print axioms Audit.P0427.checked
