import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Driver-Choice-Ride-Dispatch-Menus_TRB_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: ff7027d4431287fa085454876bb7e8715f2494043da14ff0aa5918064244f34f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  attract : Nat
  decline : Nat
  listed : Nat
  orderPct : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One driver offered at most one candidate order, with positive integer decline attractiveness. Cross-multiply the choice probability on the hundredths grid by its positive menu denominator.
-- Source: L33
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.decline ∧ v.listed ≤ 1 ∧ v.orderPct ≤ 100

def row (v : Input) : Prop :=
  v.orderPct * (v.decline + v.attract * v.listed) = 100 * v.attract * v.listed

def pass : Input := ⟨3, 1, 1, 75⟩
def fail : Input := ⟨3, 1, 0, 75⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0111
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.orderPct * (v.decline + v.attract * v.listed)) (100 * v.attract * v.listed)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0111

#print axioms Audit.P0111.checked
