import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Bin-Packing-With-Uncertain-Sizes_IJOC%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 55644ec4e3bc9804828877a00dac0ace39ffff3630e856e03f37a94138d6c652
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  load : Int
  capacity : Int
  bigM : Int
  selected : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L40
-- Scope: Scenario capacity (1d) at one bin, with integer loads, capacity and Big-M. Load aggregates all assigned items. Consider the slice M at least the load and the capacity.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.load ∧
  0 ≤ x.capacity ∧
  0 ≤ x.bigM ∧
  (x.selected = 0 ∨ x.selected = 1) ∧
  x.load ≤ x.bigM ∧ x.capacity ≤ x.bigM

def row (x : Input) : Prop :=
  x.load + (x.bigM - x.capacity) * x.selected ≤ x.bigM

def pass : Input := { load := 6, capacity := 5, bigM := 9, selected := 0 }
def fail : Input := { load := 6, capacity := 5, bigM := 9, selected := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0029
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
  hasMargin (x.load + (x.bigM - x.capacity) * x.selected) (x.bigM)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0029

#print axioms Audit.P0029.checked
