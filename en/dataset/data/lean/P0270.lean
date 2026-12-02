import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Flexible-Shuttle-Bus-Scheduling_TRC_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 5abd51f92beaa97e1cadd2a53e9ea8997f85100b26fff522ef2c4c424381905d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  earliest : Int
  pickup : Int
  waitLimit : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L36
-- Scope: New passenger-group pickup window, on integer time inputs. Pickup must follow availability and obey the maximum waiting time.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.earliest ∧
  0 ≤ x.pickup ∧
  0 ≤ x.waitLimit

def row (x : Input) : Prop :=
  x.pickup - x.earliest ≤ x.waitLimit ∧ x.earliest ≤ x.pickup

def pass : Input := { earliest := 5, pickup := 8, waitLimit := 3 }
def fail : Input := { earliest := 5, pickup := 4, waitLimit := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0270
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
  (hasMargin (x.pickup - x.earliest) (x.waitLimit)) ∧ (hasMargin (x.earliest) (x.pickup))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0270

#print axioms Audit.P0270.checked
