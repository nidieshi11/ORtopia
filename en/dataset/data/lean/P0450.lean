import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Choice-Aware-Airline-Network-Revenue-Management_TS_2009/lean/Standard.lean
   Normalized LaTeX SHA-256: 4e183e9990e341c1ffbb064b3fda05d6cc128867d7a14d8bc0c4c4ea8dbaaffd
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  inventory : Int
  fare : Int
  offsetNow : Int
  offsetNext : Int
  slopeNow : Int
  slopeNext : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: One Bellman inequality for one leg and one offered class consuming one seat; inventory is positive, arrival and conditional purchase probabilities are one. Interior-period affine coefficients are signed integers.
-- Source: L17
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  1 ≤ v.inventory ∧ 0 ≤ v.fare

def row (v : Input) : Prop :=
  v.offsetNow - v.offsetNext + v.slopeNow * v.inventory - v.slopeNext * (v.inventory - 1) ≥ v.fare

def pass : Input := ⟨2, 8, 1, 1, 6, 4⟩
def fail : Input := ⟨2, 9, 1, 1, 6, 4⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0450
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
def reformulated (v : Contract.Input) : Prop :=
  hasMargin (v.fare) (v.offsetNow - v.offsetNext + v.slopeNow * v.inventory - v.slopeNext * (v.inventory - 1))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0450

#print axioms Audit.P0450.checked
