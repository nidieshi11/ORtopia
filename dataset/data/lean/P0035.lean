import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Vehicle-To-Grid-Frequency-Regulation_MSOM%EF%BC%88UTD-24%EF%BC%89_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: f8374ebd14316fd77a8eef4a9320027bdcf46dd629c877e8d4130dce68e6325d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  reserve : Int
  baseline : Int
  chargeLimit : Int
  dischargeLimit : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L58
-- Scope: Both period-k grid power bounds (27), on integer power inputs. Battery baseline is signed.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.reserve ∧
  0 ≤ x.chargeLimit ∧
  0 ≤ x.dischargeLimit

def row (x : Input) : Prop :=
  x.reserve + x.baseline ≤ x.chargeLimit ∧ x.reserve - x.baseline ≤ x.dischargeLimit

def pass : Input := { reserve := 4, baseline := -2, chargeLimit := 3, dischargeLimit := 6 }
def fail : Input := { reserve := 4, baseline := -2, chargeLimit := 3, dischargeLimit := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0035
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
  (hasMargin (x.reserve + x.baseline) (x.chargeLimit)) ∧ (hasMargin (x.reserve - x.baseline) (x.dischargeLimit))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0035

#print axioms Audit.P0035.checked
