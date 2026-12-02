import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Single-Leg-Airfare-Offer-Selection_MS%EF%BC%88UTD-24%EF%BC%89_2004/lean/Standard.lean
   Normalized LaTeX SHA-256: 5287bd27d48e1a192e5634aede36b972d7a303f42a3cd1b3484787c7b00160c1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  fare : Nat
  previous : Int
  lessInventory : Int
  value : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: One positive-inventory Bellman row with arrival probability one, an empty offer and a single purchasable product chosen with certainty when offered. Whole-unit fares and continuation values.
-- Source: L10
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.lessInventory ∧ v.lessInventory ≤ v.previous

def row (v : Input) : Prop :=
  v.value = v.previous + max 0 ((v.fare : Int) - (v.previous - v.lessInventory))

def pass : Input := ⟨8, 10, 6, 14⟩
def fail : Input := ⟨8, 10, 6, 18⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0447
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.value) (v.previous + max 0 ((v.fare : Int) - (v.previous - v.lessInventory)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0447

#print axioms Audit.P0447.checked
