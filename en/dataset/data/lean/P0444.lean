import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Multitype-Fleet-Dispatch-And-Repositioning_IJOC%EF%BC%88UTD-24%EF%BC%89_2006/lean/Standard.lean
   Normalized LaTeX SHA-256: 7f9e9a2190fb6eedbc69bdaa727312d684380423049a33b9e423dbcb17dd6c7f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  emptyMoves : Nat
  loadedMoves : Nat
  available : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: At a fixed origin, vehicle type and time, all available vehicles must be dispatched. Empty and loaded moves aggregate over all destinations, including a hold move when represented in the input.
-- Source: L25
abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (v : Input) : Prop :=
  v.emptyMoves + v.loadedMoves = v.available

def pass : Input := ⟨2, 4, 6⟩
def fail : Input := ⟨2, 4, 7⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Loaded moves use the fleet remaining after empty dispatch. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.emptyMoves ≤ v.available ∧ v.loadedMoves = v.available - v.emptyMoves) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0444
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.emptyMoves + v.loadedMoves) (v.available)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0444

#print axioms Audit.P0444.checked
