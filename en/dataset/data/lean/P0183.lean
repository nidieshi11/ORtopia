import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Automotive-Inbound-Deliveries-And-Container-Returns_TRE_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 4636d1a252d881f471749cd7e8bdf15d69222ac53a270db491946e7a3d6875a5
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  previous : Nat
  received : Nat
  safetyStock : Nat
  firstPeriod : Nat
  endingStock : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One supplier's stock updating equation, specialized to four periods, with fractions in hundredths. Receipts aggregate the three modes and safety stock enters only in the first period.
-- Source: L44
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.received ≤ 100 ∧ v.firstPeriod ≤ 1

def row (v : Input) : Prop :=
  v.endingStock + 25 = v.previous + v.received + v.safetyStock * v.firstPeriod

def pass : Input := ⟨20, 35, 10, 1, 40⟩
def fail : Input := ⟨20, 35, 10, 0, 40⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0183
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.endingStock + 25) (v.previous + v.received + v.safetyStock * v.firstPeriod)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0183

#print axioms Audit.P0183.checked
