import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Truck-Supported-Drone-Delivery-Scheduling_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: c72a68c11698687529c0e116cfd7c89451247e8f44e63a00c07ab5e814391cb0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  customerTime : Int
  recoveryTime : Int
  travelJC : Int
  arcCJ : Int
  bigM : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L50
-- Scope: Return-leg synchronization for a customer c and recovery node j on an integer time grid. The flight lookup is explicitly t^D_{jc}, whereas the selection flag is beta_{cjdk}.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.customerTime ∧
  0 ≤ x.recoveryTime ∧
  0 ≤ x.travelJC ∧
  (x.arcCJ = 0 ∨ x.arcCJ = 1) ∧
  0 < x.bigM

def row (x : Input) : Prop :=
  x.customerTime + x.travelJC - x.bigM * (1-x.arcCJ) ≤ x.recoveryTime

def pass : Input := { customerTime := 3, recoveryTime := 8, travelJC := 5, arcCJ := 1, bigM := 20 }
def fail : Input := { customerTime := 3, recoveryTime := 7, travelJC := 5, arcCJ := 1, bigM := 20 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0189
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
  hasMargin (x.customerTime + x.travelJC - x.bigM * (1-x.arcCJ)) (x.recoveryTime)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0189

#print axioms Audit.P0189.checked
