import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Dynamic-Pricing-With-Financial-Milestones_MS%EF%BC%88UTD-24%EF%BC%89_2012/lean/Standard.lean
   Normalized LaTeX SHA-256: a6c4cdeb0d2f9ca6c5541904db5fa8a2d2c7bf010210accad536cc7a219ae52f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  salesA : Int
  salesB : Int
  stock : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L20
-- Scope: Terminal inventory restriction (4). For a finite two-outcome demand law with positive mass on each outcome, cumulative unit sales on both outcomes must respect the common stock.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.salesA ∧ 0 ≤ x.salesB ∧ 0 ≤ x.stock

def row (x : Input) : Prop :=
  x.salesA ≤ x.stock ∧ x.salesB ≤ x.stock

def pass : Input := { salesA := 2, salesB := 5, stock := 5 }
def fail : Input := { salesA := 2, salesB := 6, stock := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0486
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
  (hasMargin (x.salesA) (x.stock)) ∧ (hasMargin (x.salesB) (x.stock))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0486

#print axioms Audit.P0486.checked
