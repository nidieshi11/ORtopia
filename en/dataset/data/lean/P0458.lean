import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Budget-Constrained-Online-Probing-And-Allocation_OR%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 28a57329eb906f9a44df38b9e0438a8ea06aad7b61f4dd09470a7922234a3329
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  afterProbe : Int
  direct : Int
  unitDen : Int
  budget : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L12
-- Scope: Acceptance resource budget with one type and one revealed outcome. Direct and post-probe acceptance volumes use a shared positive integer denominator.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.afterProbe ∧
  0 ≤ x.direct ∧
  0 < x.unitDen ∧
  0 ≤ x.budget

def row (x : Input) : Prop :=
  x.afterProbe + x.direct ≤ x.budget * x.unitDen

def pass : Input := { afterProbe := 1, direct := 2, unitDen := 3, budget := 1 }
def fail : Input := { afterProbe := 2, direct := 2, unitDen := 3, budget := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0458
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
  hasMargin (x.afterProbe + x.direct) (x.budget * x.unitDen)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0458

#print axioms Audit.P0458.checked
