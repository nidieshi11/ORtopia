import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Electric-Delivery-Charging-Discharging_TRC_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: be108abfacdd504ae110199e4db4f3001392e5878235bd68be389fb6f7a92329
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  charging : Nat
  discharging : Nat
  visited : Nat
  deriving Repr

end Contract

-- P0363
-- Source: L54
-- Scope: A station visit links mutually exclusive charging and discharging to the vehicle visiting that station in one period. Counts are binary per visit and action.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.charging ≤ 1 ∧ x.discharging ≤ 1 ∧ x.visited ≤ 1

def row (x : Input) : Prop :=
  x.charging + x.discharging ≤ x.visited

def pass : Input :=
  { charging := 0, discharging := 1, visited := 1 }

def fail : Input :=
  { charging := 1, discharging := 0, visited := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0363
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
  hasMargin (x.charging + x.discharging) (x.visited)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0363

#print axioms Audit.P0363.checked
