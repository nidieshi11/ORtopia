import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Booking-Based-Autonomous-Bus-Scheduling_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: bb795de00941d30c2419bf571e4e539a1ccab4b87822eeafb62fc469eb9f3710
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arrival : Int
  dwell : Int
  departure : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L43
-- Scope: Departure identity for one trip and visit with integer-valued arrival, dwell, and departure times.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.arrival ∧
  0 ≤ x.dwell ∧
  0 ≤ x.departure

def row (x : Input) : Prop :=
  x.departure = x.arrival + x.dwell

def pass : Input := { arrival := 420, dwell := 3, departure := 423 }
def fail : Input := { arrival := 420, dwell := 3, departure := 420 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0110
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.departure) (x.arrival + x.dwell)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0110

#print axioms Audit.P0110.checked
