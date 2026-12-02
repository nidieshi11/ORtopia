import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Capacitated-Fixed-Charge-Freight-Routing_IJOC%EF%BC%88UTD-24%EF%BC%89_2010/lean/Standard.lean
   Normalized LaTeX SHA-256: 9444bda3cc01af2c922d24a3c56f212db5c5699fb7a28bcf337e919b3c787b84
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  demandA : Nat
  demandB : Nat
  usesA : Nat
  usesB : Nat
  capacity : Nat
  enabled : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Activated arc capacity with two commodities, one candidate path using the arc per commodity and positive integer demands. Each traversal flag and the activation flag are binary.
-- Source: L18
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.demandA ∧ 0 < v.demandB ∧ v.usesA ≤ 1 ∧ v.usesB ≤ 1 ∧ v.enabled ≤ 1

def row (v : Input) : Prop :=
  v.demandA * v.usesA + v.demandB * v.usesB ≤ v.capacity * v.enabled

def pass : Input := ⟨3, 4, 1, 1, 7, 1⟩
def fail : Input := ⟨3, 4, 1, 1, 7, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. An open arc has ordinary capacity. With positive demands a closed arc forbids each traversal. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.enabled = 0 → v.usesA = 0 ∧ v.usesB = 0) ∧ (v.enabled = 1 → v.demandA * v.usesA + v.demandB * v.usesB ≤ v.capacity)) := by
  unfold domain at h
  unfold row
  have e : v.enabled = 0 ∨ v.enabled = 1 := by omega
  have a : v.usesA = 0 ∨ v.usesA = 1 := by omega
  have b : v.usesB = 0 ∨ v.usesB = 1 := by omega
  rcases e with he | he <;> rcases a with ha | ha <;> rcases b with hb | hb <;> simp [he, ha, hb] <;> omega

end Standard

namespace Audit.P0007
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
  hasMargin (v.demandA * v.usesA + v.demandB * v.usesB) (v.capacity * v.enabled)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0007

#print axioms Audit.P0007.checked
