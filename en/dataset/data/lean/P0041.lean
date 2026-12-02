import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Truck-Drone-Multivisit-Pickup-Delivery_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 02d0e23a12a4255ed66056862e7d38a3e7b2caefae9534d6cc3fb5e78b191c65
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  modeZero : Int
  modeOne : Int
  modeTwo : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L33
-- Scope: Arc-use constraint (3) for a fleet of exactly one vehicle and one admissible non-depot-to-depot arc, retaining all three binary arc modes.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.modeZero = 0 ∨ x.modeZero = 1) ∧
  (x.modeOne = 0 ∨ x.modeOne = 1) ∧
  (x.modeTwo = 0 ∨ x.modeTwo = 1)

def row (x : Input) : Prop :=
  x.modeZero + x.modeOne + x.modeTwo ≤ 1

def pass : Input := { modeZero := 0, modeOne := 1, modeTwo := 0 }
def fail : Input := { modeZero := 0, modeOne := 1, modeTwo := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0041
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
  hasMargin (x.modeZero + x.modeOne + x.modeTwo) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0041

#print axioms Audit.P0041.checked
