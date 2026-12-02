import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Ridesharing-Dispatch-Repositioning-And-Transit-Transfers_TRE_2019/lean/Standard.lean
   Normalized LaTeX SHA-256: 2ed38bba45337664d244e673701d13e4eec29aff7b2852c5ada6ee0533dc1000
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  prevSlot : Int
  currSlot : Int
  denom : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L29
-- Scope: Ordering of adjacent idle-vehicle positions at one repositioning node (5). Both occupancy values in the continuous relaxation (14) are represented by rational numerators with a common positive denominator.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.denom ∧ 0 ≤ x.prevSlot ∧ x.prevSlot ≤ x.denom ∧ 0 ≤ x.currSlot ∧ x.currSlot ≤ x.denom

def row (x : Input) : Prop :=
  x.currSlot ≤ x.prevSlot

def pass : Input := { prevSlot := 3, currSlot := 2, denom := 4 }
def fail : Input := { prevSlot := 2, currSlot := 3, denom := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0495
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
  hasMargin (x.currSlot) (x.prevSlot)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0495

#print axioms Audit.P0495.checked
