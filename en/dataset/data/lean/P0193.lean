import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Shared-Trip-Parcel-Delivery_TRE_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 99a44bf4d639f0c21ffaa58443854f03ce2021e88fbc093c5fc24a2670de8803
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  lastDrop : Int
  lastLeg : Int
  driverArrival : Int
  deadline : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L25
-- Scope: Final shared-trip leg: travel from the last parcel recipient to the occasional driver destination, in nonnegative integer time, subject to the driver arrival deadline.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.lastDrop ∧
  0 ≤ x.lastLeg ∧
  0 ≤ x.driverArrival ∧
  0 ≤ x.deadline

def row (x : Input) : Prop :=
  x.lastDrop + x.lastLeg ≤ x.driverArrival ∧ x.driverArrival ≤ x.deadline

def pass : Input := { lastDrop := 5, lastLeg := 2, driverArrival := 7, deadline := 8 }
def fail : Input := { lastDrop := 5, lastLeg := 2, driverArrival := 9, deadline := 8 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0193
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.lastDrop + x.lastLeg) (x.driverArrival)) ∧ (hasMargin (x.driverArrival) (x.deadline))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0193

#print axioms Audit.P0193.checked
