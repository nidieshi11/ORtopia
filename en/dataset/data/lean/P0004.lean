import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Crowdsourced-Last-Mile-Delivery_MSOM%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: deac45bce9d1c7b89752de21195a115fe27cf675d805d9893bd638a11c1400d4
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  load : Nat
  probability : Nat
  margin : Nat
  scale : Nat
  deriving Repr

end Contract

-- P0004
-- Source: L43
-- Scope: Utilization bound (14d) for an integer load factor R and rational P and epsilon on a common grid. Probability and safety-margin endpoints follow (14f) and the parameter definition.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.probability ∧ x.probability ≤ x.scale ∧ 0 < x.margin ∧ x.margin < x.scale

def row (x : Input) : Prop :=
  x.load * x.probability + x.margin ≤ x.scale

def pass : Input :=
  { load := 2, probability := 4, margin := 2, scale := 10 }

def fail : Input :=
  { load := 2, probability := 5, margin := 2, scale := 10 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0004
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
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.load * x.probability + x.margin) (x.scale)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0004

#print axioms Audit.P0004.checked
