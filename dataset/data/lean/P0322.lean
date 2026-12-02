import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/10_emergency_response/Relief-Delivery-And-Casualty-Evacuation_TRE_2012/lean/Standard.lean
   Normalized LaTeX SHA-256: 3df83bb9a58989f58189c5092e9d5e31edbe813a6db6396849cac2cbef4d1712
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  demandA : Nat
  demandB : Nat
  supply : Nat
  shortA : Nat
  shortB : Nat
  deriving Repr

end Contract

-- P0322
-- Source: L35
-- Scope: Commodity-wide shortage (5) across two demand centers on an integer quantity grid. Natural subtraction implements max(total demand minus supply, 0).

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.shortA + x.shortB = x.demandA + x.demandB - x.supply

def pass : Input :=
  { demandA := 3, demandB := 4, supply := 5, shortA := 1, shortB := 1 }

def fail : Input :=
  { demandA := 3, demandB := 4, supply := 5, shortA := 1, shortB := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0322
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.shortA + x.shortB) (x.demandA + x.demandB - x.supply)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0322

#print axioms Audit.P0322.checked
