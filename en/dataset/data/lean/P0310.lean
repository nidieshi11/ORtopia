import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/10_emergency_response/Urgent-Relief-Supply-Allocation_TRE_2007/lean/Standard.lean
   Normalized LaTeX SHA-256: cfdf90cd2142fc28ccea8a11fa500d73f212b48f65b4f2d28e33e20119b81591
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  shipment : Nat
  demand : Nat
  fulfilledPct : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: An active relief group in one period, with positive whole-unit demand, total whole-unit shipments and fulfillment measured in hundredths. Tests the ratio definition before utility normalization.
-- Source: L22
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 < v.demand ∧ v.fulfilledPct ≤ 100

def row (v : Input) : Prop :=
  100 * v.shipment = v.demand * v.fulfilledPct

def pass : Input := ⟨6, 8, 75⟩
def fail : Input := ⟨6, 8, 74⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0310
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (100 * v.shipment) (v.demand * v.fulfilledPct)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0310

#print axioms Audit.P0310.checked
