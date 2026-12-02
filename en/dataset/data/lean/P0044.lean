import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Cost-Uncertainty-And-Information-Acquisition_MS%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 828b19e87560cfbd0b0d9fa1884769162c054173e65d21a649b2f718d25f1c06
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  decision : Nat
  weightPct : Nat
  productPct : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: A single coordinate of the three product-linearization inequalities in lines 41–43, on a binary decision and a selection weight measured in hundredths.
-- Source: L41
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.decision ≤ 1 ∧ v.weightPct ≤ 100 ∧ v.productPct ≤ 100

def row (v : Input) : Prop :=
  v.productPct ≤ 100 * v.decision ∧ v.productPct ≤ v.weightPct ∧ v.weightPct + 100 * v.decision ≤ v.productPct + 100

def pass : Input := ⟨1, 40, 40⟩
def fail : Input := ⟨1, 40, 39⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Copy the selection weight for an active decision and zero it for an inactive decision. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ ((v.decision = 0 ∧ v.productPct = 0) ∨ (v.decision = 1 ∧ v.productPct = v.weightPct)) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0044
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
  (hasMargin (v.productPct) (100 * v.decision)) ∧ ((hasMargin (v.productPct) (v.weightPct)) ∧ (hasMargin (v.weightPct + 100 * v.decision) (v.productPct + 100)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0044

#print axioms Audit.P0044.checked
