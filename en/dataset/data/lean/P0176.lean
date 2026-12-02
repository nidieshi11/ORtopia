import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/AC-Power-Flow-And-Generation-Dispatch_IJOC%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 53e0cc12dee4ab5a9319f3ac8d3a10539b01dc674c566e8892479d6e1cd15fa6
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  activePower : Int
  reactivePower : Int
  rating : Int
  deriving Repr

end Contract

-- P0176
-- Source: L24
-- Scope: One branch apparent-power limit. Active and reactive flows may have either sign in the integer grid, with a nonnegative thermal rating.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.rating

def row (x : Input) : Prop :=
  x.activePower ^ 2 + x.reactivePower ^ 2 ≤ x.rating ^ 2

def pass : Input :=
  { activePower := -3, reactivePower := 4, rating := 5 }

def fail : Input :=
  { activePower := -3, reactivePower := 5, rating := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0176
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
  hasMargin (x.activePower ^ 2 + x.reactivePower ^ 2) (x.rating ^ 2)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0176

#print axioms Audit.P0176.checked
