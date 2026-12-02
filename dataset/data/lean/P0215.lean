import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/02_industrial_production_scheduling/Multi-Period-Mine-Port-Planning_MS%EF%BC%88UTD-24%EF%BC%89_2016/lean/Standard.lean
   Normalized LaTeX SHA-256: 29d58893d52b41dd135de2ae37403bbe41fa39fc3088dc10f92e247c48f664b0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  trainTonnage : Nat
  allocationA : Nat
  allocationB : Nat
  portCapacity : Nat
  deriving Repr

end Contract

-- P0215
-- Source: L26
-- Scope: Port-period capacity constraint L26–28 with two contributing train allocations and all other terms zero. Each unit carries the common train tonnage; integral tonnage and train-count slice.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.trainTonnage

def row (x : Input) : Prop :=
  x.trainTonnage * (x.allocationA + x.allocationB) ≤ x.portCapacity

def pass : Input :=
  { trainTonnage := 4, allocationA := 1, allocationB := 2, portCapacity := 12 }

def fail : Input :=
  { trainTonnage := 4, allocationA := 1, allocationB := 2, portCapacity := 11 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0215
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  hasMargin (x.trainTonnage * (x.allocationA + x.allocationB)) (x.portCapacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0215

#print axioms Audit.P0215.checked
