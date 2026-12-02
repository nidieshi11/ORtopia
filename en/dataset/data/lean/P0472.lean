import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Information-Acquisition-And-Forecast-Based-Contracts_MS%EF%BC%88UTD-24%EF%BC%89_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: 47fd9af48a0eea73ae5f3ecc4cfae3f59d6cb2f2b90ed136ef970ed3b50380a3
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  truth : Int
  misreport : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L25
-- Scope: Truth-telling IC1 for one realized signal and one fixed possible misreport in formulation P2. The two coordinates are the respective interim payoffs on an integer grid; the other IC and participation constraints are outside this row.
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.truth ≥ x.misreport

def pass : Input := { truth := 5, misreport := 4 }
def fail : Input := { truth := 3, misreport := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0472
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
  hasMargin (x.misreport) (x.truth)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0472

#print axioms Audit.P0472.checked
