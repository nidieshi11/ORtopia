import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Adoption-Aware-Multimodal-Transit-Design_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: a80104f769039845485f2fc9200a1dc0afa840fee2d8c73529a923b210a29dfa
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  assignedCost : Nat
  pathCost : Nat
  bigM : Nat
  pathFeasible : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Path-cost bound at one trip and path, restricted to nonnegative integer costs and big-M values, with binary path feasibility.
-- Source: L52
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.pathFeasible ≤ 1

def row (v : Input) : Prop :=
  v.assignedCost ≤ v.pathCost + v.bigM * (1 - v.pathFeasible)

def pass : Input := ⟨7, 5, 2, 0⟩
def fail : Input := ⟨7, 5, 2, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0027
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
  hasMargin (v.assignedCost) (v.pathCost + v.bigM * (1 - v.pathFeasible))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0027

#print axioms Audit.P0027.checked
