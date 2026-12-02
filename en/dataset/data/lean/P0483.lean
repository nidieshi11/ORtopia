import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Hybrid-Adaptive-Pickup-And-Delivery-Control_TS_2009/lean/Standard.lean
   Normalized LaTeX SHA-256: 5fff329d8239f3f89f7256bebb871b99e594c9a29f865dc5e4723b51c7f8db91
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  length : Int
  pickup : Int
  delivery : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L59
-- Scope: Admissible discrete pickup and delivery insertion positions for one vehicle after adding a request (lines 59–62). Both positions refer to the new sequence and pickup must precede delivery.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  2 ≤ x.length ∧ 1 ≤ x.pickup ∧ x.pickup ≤ x.length ∧ 1 ≤ x.delivery ∧ x.delivery ≤ x.length

def row (x : Input) : Prop :=
  x.pickup ≤ x.length - 1 ∧ 2 ≤ x.delivery ∧ x.pickup < x.delivery

def pass : Input := { length := 5, pickup := 2, delivery := 5 }
def fail : Input := { length := 5, pickup := 4, delivery := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0483
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Int) : Prop := ∃ slack : Int, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Int) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

def positiveMargin (use limit : Int) : Prop := ∃ slack : Int, 0 < slack ∧ use + slack = limit

theorem positiveMargin_spec (a b : Int) : positiveMargin a b ↔ a < b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.pickup) (x.length - 1)) ∧ ((hasMargin (2) (x.delivery)) ∧ (positiveMargin (x.pickup) (x.delivery)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec, positiveMargin_spec]

end Audit.P0483

#print axioms Audit.P0483.checked
