import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Rail-Express-Capacity-Planning_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 022149709dcd15e3874396b34b4e6dddb724ee0bcda93174354f8b87043ceacd
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  loaded : Nat
  originalCapacity : Nat
  unitCapacity : Nat
  configured : Nat
  converted : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Scenario-specific freight loading limit for one train in K2. A binary conversion flag gates the original capacity, and each configured unit contributes c2 capacity.
-- Source: L43
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.converted ≤ 1

def row (v : Input) : Prop :=
  v.loaded ≤ v.originalCapacity * (1 - v.converted) + v.unitCapacity * v.configured

def pass : Input := ⟨9, 5, 3, 3, 1⟩
def fail : Input := ⟨10, 5, 3, 3, 1⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0195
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
def reformulated (v : Contract.Input) : Prop :=
  hasMargin (v.loaded) (v.originalCapacity * (1 - v.converted) + v.unitCapacity * v.configured)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0195

#print axioms Audit.P0195.checked
