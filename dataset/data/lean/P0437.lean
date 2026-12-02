import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/09_healthcare/Combination-Chemotherapy-Dose-Scheduling_IJOC%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 6f88c5b95268a1338f84b063fd06f3f25a25b80370952a1a8251e050dfb5ed08
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  effective : Int
  concentration : Int
  threshold : Int
  bound : Int
  switchOn : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L19
-- Scope: One drug-period threshold linearization, rows (10a) through (10d). Use integer units, with nonnegative concentration and threshold. Positivity of the effective variable is tested inside the row.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.concentration ∧
  0 ≤ x.threshold ∧
  0 < x.bound ∧
  (x.switchOn = 0 ∨ x.switchOn = 1)

def row (x : Input) : Prop :=
  0 ≤ x.effective ∧ x.concentration - x.threshold ≤ x.effective ∧ x.effective ≤ x.bound * x.switchOn ∧ x.effective ≤ x.concentration - x.threshold + x.bound * (1-x.switchOn)

def pass : Input := { effective := 3, concentration := 7, threshold := 4, bound := 10, switchOn := 1 }
def fail : Input := { effective := 4, concentration := 7, threshold := 4, bound := 10, switchOn := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0437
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
  (hasMargin (0) (x.effective)) ∧ ((hasMargin (x.concentration - x.threshold) (x.effective)) ∧ ((hasMargin (x.effective) (x.bound * x.switchOn)) ∧ (hasMargin (x.effective) (x.concentration - x.threshold + x.bound * (1-x.switchOn)))))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0437

#print axioms Audit.P0437.checked
