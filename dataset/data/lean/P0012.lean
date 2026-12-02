import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Surgery-And-Recovery-Room-Scheduling_MSOM%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: e6042e0018530f880ee8f5a060753267e17085b3f4409475719388a8a2ae0125
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  finishOR : Int
  finishPACU : Int
  recovery : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L81
-- Scope: Stage handover (9) for one patient. Both completion times and the recovery duration are expressed in integer periods.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.finishOR ∧
  0 ≤ x.finishPACU ∧
  0 < x.recovery

def row (x : Input) : Prop :=
  x.finishPACU ≤ x.finishOR + x.recovery

def pass : Input := { finishOR := 4, finishPACU := 7, recovery := 3 }
def fail : Input := { finishOR := 4, finishPACU := 8, recovery := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0012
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
  hasMargin (x.finishPACU) (x.finishOR + x.recovery)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0012

#print axioms Audit.P0012.checked
