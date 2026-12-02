import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Shipper-Choice-Freight-Network-Pricing_TRE_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: de8825d0592f1fea3d60e735ed1ddc4f67d54dee1d14b2c9daf5b0ecbeeb67e5
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  frequency : Int
  multiplier : Int
  allocated : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L24
-- Scope: Frequency bound (3) for one service and vehicle type, using integer positive assignment and frequency and a positive integer multiplier W.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.frequency ∧
  0 < x.multiplier ∧
  0 < x.allocated

def row (x : Input) : Prop :=
  x.frequency ≤ x.multiplier * x.allocated

def pass : Input := { frequency := 6, multiplier := 3, allocated := 2 }
def fail : Input := { frequency := 7, multiplier := 3, allocated := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0443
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
  hasMargin (x.frequency) (x.multiplier * x.allocated)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0443

#print axioms Audit.P0443.checked
