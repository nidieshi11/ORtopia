import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Retailer-Forecasting-Rebates-And-Returns_MS%EF%BC%88UTD-24%EF%BC%89_2009/lean/Standard.lean
   Normalized LaTeX SHA-256: dd31c53077db6aa3638de32e63f755bd67bb110659cc26c067fe9dae122d1275
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  uninformed : Int
  high : Int
  low : Int
  cost : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L16
-- Scope: Information-acquisition IC for the no-forecast rebate contract with two equally likely forecast types. Payoffs and acquisition cost are in whole monetary units; each informed type may opt out.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.cost

def row (x : Input) : Prop :=
  2 * (x.uninformed + x.cost) ≥ max x.high 0 + max x.low 0

def pass : Input := { uninformed := 2, high := 8, low := -1, cost := 2 }
def fail : Input := { uninformed := 2, high := 8, low := -1, cost := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0471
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
  hasMargin (max x.high 0 + max x.low 0) (2 * (x.uninformed + x.cost))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0471

#print axioms Audit.P0471.checked
