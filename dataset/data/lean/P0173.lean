import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Solar-And-Storage-Planning_TRD_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: c13e9c639705e91a69ecbb6a25db0e4c898b312565e478a19516a5546566ad0a
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  countA : Int
  powerA : Int
  countB : Int
  powerB : Int
  siteCapacity : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L17
-- Scope: Terminal power-connection limit for two charger types, with integer charger counts, rated powers and site capacity.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.countA ∧
  0 < x.powerA ∧
  0 ≤ x.countB ∧
  0 < x.powerB ∧
  0 ≤ x.siteCapacity

def row (x : Input) : Prop :=
  x.countA * x.powerA + x.countB * x.powerB ≤ x.siteCapacity

def pass : Input := { countA := 2, powerA := 3, countB := 1, powerB := 5, siteCapacity := 11 }
def fail : Input := { countA := 2, powerA := 3, countB := 1, powerB := 5, siteCapacity := 10 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0173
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
  hasMargin (x.countA * x.powerA + x.countB * x.powerB) (x.siteCapacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0173

#print axioms Audit.P0173.checked
