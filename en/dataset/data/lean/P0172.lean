import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Veterans-HIV-Screening-And-Care-Planning_OR%EF%BC%88UTD-24%EF%BC%89_2015/lean/Standard.lean
   Normalized LaTeX SHA-256: c1894050de5441ebf35f24578da0404a0005928fc6b71b507228ea4c06930a57
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  returned : Nat
  waiting : Nat
  newlySampled : Nat
  deriving Repr

end Contract

-- P0172
-- Source: L61
-- Scope: Return of screening results is bounded by waiting plus newly sampled patients at one stage in I_W, one risk group, and one month. Integer patient-count slice.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.returned ≤ x.waiting + x.newlySampled

def pass : Input :=
  { returned := 4, waiting := 1, newlySampled := 3 }

def fail : Input :=
  { returned := 5, waiting := 1, newlySampled := 3 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0172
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
  hasMargin (x.returned) (x.waiting + x.newlySampled)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0172

#print axioms Audit.P0172.checked
