import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/11_information_quantum_technology/Cloud-Server-Deployment-Under-Uncertainty_MSOM%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 6ceff43ff3094ae599fea0c6d65a4f314bfd225de4dc8d3575a89ca1ec5d0f6e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  totalRows : Nat
  freeRows : Nat
  newRows : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: New rows plus initially free rows cannot exceed total rows at one compatible data center. All three inputs are nonnegative row counts.
-- Source: L110
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.freeRows ≤ v.totalRows

def row (v : Input) : Prop :=
  v.freeRows + v.newRows ≤ v.totalRows

def pass : Input := ⟨9, 5, 4⟩
def fail : Input := ⟨9, 5, 5⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0058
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
  hasMargin (v.freeRows + v.newRows) (v.totalRows)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0058

#print axioms Audit.P0058.checked
