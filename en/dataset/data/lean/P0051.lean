import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Split-Pickup-Delivery-Routing_IJOC%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: a7152ca6f9598818d14d730358f3104a41e17deb2c232d1bd86669bef36d7c85
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  quantity : Nat
  demand : Nat
  capacity : Nat
  leaves : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: For one pickup customer of positive integral demand and one vehicle, limit its split quantity by min(demand, vehicle capacity) times the number of selected outgoing arcs (one possible arc here).
-- Source: L63
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.demand ∧ 0 < v.capacity ∧ v.leaves ≤ 1

def row (v : Input) : Prop :=
  v.quantity ≤ min v.demand v.capacity * v.leaves

def pass : Input := ⟨4, 7, 4, 1⟩
def fail : Input := ⟨5, 7, 4, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0051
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
  hasMargin (v.quantity) (min v.demand v.capacity * v.leaves)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0051

#print axioms Audit.P0051.checked
