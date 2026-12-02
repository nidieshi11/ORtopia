import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Inventory-Procurement-With-Demand-Risk_IJOC%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 230f7a693ef904e3e80e22fdda0259b2669bd3ea19cb8049b9353ed2b101dee2
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  selected : Nat
  positiveRadius : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Scenario-count cut for N=10 and epsilon=1/5, so floor(N epsilon)=2. selected counts binary flags; positiveRadius denotes the predicate theta>0.
-- Source: L63
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.selected ≤ 10 ∧ v.positiveRadius ≤ 1

def row (v : Input) : Prop :=
  8 + v.positiveRadius ≤ v.selected

def pass : Input := ⟨8, 0⟩
def fail : Input := ⟨8, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. A positive radius raises the required count from eight to nine. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.positiveRadius = 0 ∧ v.selected ≥ 8) ∨ (v.positiveRadius = 1 ∧ v.selected ≥ 9)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0036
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
  hasMargin (8 + v.positiveRadius) (v.selected)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0036

#print axioms Audit.P0036.checked
