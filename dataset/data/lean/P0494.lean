import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Last-Mile-Routing-With-Mobile-Parcel-Lockers_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: cf32ed5513e99b461600f16f9ade793249be698430278e7a52fb67ad17b6a993
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  loadA : Int
  loadB : Int
  capacity : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L56
-- Scope: The approved physical model’s capacity between successive occurrences of the depot for one locker. This row specializes to two tasks on that same loading trip, with nonnegative integer task loads.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.loadA ∧ 0 ≤ x.loadB ∧ 0 < x.capacity

def row (x : Input) : Prop :=
  x.loadA + x.loadB ≤ x.capacity

def pass : Input := { loadA := 3, loadB := 4, capacity := 7 }
def fail : Input := { loadA := 3, loadB := 4, capacity := 6 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0494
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
  hasMargin (x.loadA + x.loadB) (x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0494

#print axioms Audit.P0494.checked
