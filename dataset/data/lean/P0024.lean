import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Food-Aid-Basket-And-Distribution_OR%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 53d792027cf19a1f68df8da7435d62b35e5b2b7b4f421fd9c3806d486c57f82b
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  nutrientA : Nat
  amountA : Nat
  nutrientB : Nat
  amountB : Nat
  need : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: A single nutrient requirement with two foods, using whole-number nutrient coefficients, basket amounts and requirement.
-- Source: L62
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.nutrientA * v.amountA + v.nutrientB * v.amountB ≥ v.need

def pass : Input := ⟨2, 3, 1, 4, 10⟩
def fail : Input := ⟨2, 3, 1, 4, 11⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0024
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
  hasMargin (v.need) (v.nutrientA * v.amountA + v.nutrientB * v.amountB)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0024

#print axioms Audit.P0024.checked
