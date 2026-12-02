import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Resilient-Intermodal-Freight-Planning_TRE_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: bf63563b968e99fb0a2cbe063b3063dd54ecec034c6e9c747d2b0a66ad1bd2b4
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  flow : Nat
  baseCapacity : Nat
  lossPct : Nat
  prepared : Nat
  recovered : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Scenario freight capacity on one arc; integer base capacity and total flow, percentage loss and two binary actions. Preparation and recovery restore 20% and 50% of base capacity respectively.
-- Source: L48
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.lossPct ≤ 100 ∧ v.prepared ≤ 1 ∧ v.recovered ≤ 1

def row (v : Input) : Prop :=
  100 * v.flow ≤ v.baseCapacity * (100 - v.lossPct + 20 * v.prepared + 50 * v.recovered)

def pass : Input := ⟨70, 100, 100, 1, 1⟩
def fail : Input := ⟨71, 100, 100, 1, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0199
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
  hasMargin (100 * v.flow) (v.baseCapacity * (100 - v.lossPct + 20 * v.prepared + 50 * v.recovered))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0199

#print axioms Audit.P0199.checked
