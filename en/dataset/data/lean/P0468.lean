import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Payoff-Learning-And-Routing-In-Skill-Based-Queues_StochSys_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 673d2185945b5810f101e6bc103b96db10d822ef86b4a9e35b0668cc654760b6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  time : Nat
  serviceRate : Nat
  slack : Nat
  completedA : Nat
  completedB : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Expected-completion bound for one server and observation time. Two compatible customer classes; service rate, epsilon, expectations and time are restricted to whole units.
-- Source: L18
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.serviceRate ∧ 0 < v.slack ∧ v.slack < v.serviceRate

def row (v : Input) : Prop :=
  v.completedA + v.completedB + v.time * v.slack ≤ v.time * v.serviceRate

def pass : Input := ⟨3, 4, 1, 5, 4⟩
def fail : Input := ⟨3, 4, 1, 5, 5⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0468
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
  hasMargin (v.completedA + v.completedB + v.time * v.slack) (v.time * v.serviceRate)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0468

#print axioms Audit.P0468.checked
