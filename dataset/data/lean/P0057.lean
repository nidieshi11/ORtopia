import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Fuel-Constrained-Generator-Commitment_IJOC%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 7a2e085f800354a7a0fc6761271d3bdf6f77d84ad03b4d037b6a1566e572a242
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  online : Int
  minimum : Int
  maximum : Int
  generation : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L56
-- Scope: Generator operating band (one period), on integral generation and bounds. Production limits scale with commitment.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.online = 0 ∨ x.online = 1) ∧
  0 ≤ x.minimum ∧
  0 ≤ x.maximum ∧
  0 ≤ x.generation ∧
  x.minimum ≤ x.maximum

def row (x : Input) : Prop :=
  x.minimum * x.online ≤ x.generation ∧ x.generation ≤ x.maximum * x.online

def pass : Input := { online := 1, minimum := 2, maximum := 5, generation := 2 }
def fail : Input := { online := 0, minimum := 2, maximum := 5, generation := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0057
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
  (hasMargin (x.minimum * x.online) (x.generation)) ∧ (hasMargin (x.generation) (x.maximum * x.online))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0057

#print axioms Audit.P0057.checked
