import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Charging-With-Battery-Degradation_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 64f1ef0bf2457a1a7d9737f2b935602e6cf1d378ff7ed811bebccefcc1c3ecab
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  sucEnergy : Int
  prevEnergy : Int
  rate : Int
  duration : Int
  active : Int
  consumption : Int
  bigM : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L26
-- Scope: Conditional state-of-charge balance on one bus connection. Inputs are an integer slice of energy, charging rate and time, retaining the binary connection and both Big-M bounds.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.sucEnergy ∧
  0 ≤ x.prevEnergy ∧
  0 ≤ x.rate ∧
  0 ≤ x.duration ∧
  (x.active = 0 ∨ x.active = 1) ∧
  0 ≤ x.consumption ∧
  0 < x.bigM

def row (x : Input) : Prop :=
  -(x.bigM * (1-x.active)) ≤ x.sucEnergy - x.prevEnergy - x.rate * x.duration + x.active * x.consumption ∧ x.sucEnergy - x.prevEnergy - x.rate * x.duration + x.active * x.consumption ≤ x.bigM * (1-x.active)

def pass : Input := { sucEnergy := 9, prevEnergy := 7, rate := 2, duration := 3, active := 1, consumption := 4, bigM := 30 }
def fail : Input := { sucEnergy := 10, prevEnergy := 7, rate := 2, duration := 3, active := 1, consumption := 4, bigM := 30 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0148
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
  (hasMargin (-(x.bigM * (1-x.active))) (x.sucEnergy - x.prevEnergy - x.rate * x.duration + x.active * x.consumption)) ∧ (hasMargin (x.sucEnergy - x.prevEnergy - x.rate * x.duration + x.active * x.consumption) (x.bigM * (1-x.active)))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0148

#print axioms Audit.P0148.checked
