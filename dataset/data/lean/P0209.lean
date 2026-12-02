import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Zonal-Power-Market-Clearing_OR%EF%BC%88UTD-24%EF%BC%89_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: c2856eb05fb14d60efe791dfcc0743097bd79b8f1613ad756c362cf371cb85a3
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  baseMWh : Nat
  bidMWh : Nat
  reserveMWh : Nat
  maximum : Nat
  onFlag : Nat
  bidPct : Nat
  reservePct : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: One slow generator with one production bid. Integer capacities, binary commitment, accepted bid and reserve fractions in hundredths. Includes gating at lines 35–36.
-- Source: L37
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.onFlag ≤ 1 ∧ v.bidPct ≤ 100 ∧ v.reservePct ≤ 100

def row (v : Input) : Prop :=
  v.bidPct ≤ 100 * v.onFlag ∧ v.reservePct ≤ 100 * v.onFlag ∧ 100 * v.baseMWh * v.onFlag + v.bidMWh * v.bidPct + v.reserveMWh * v.reservePct ≤ 100 * v.maximum

def pass : Input := ⟨2, 4, 2, 5, 1, 50, 50⟩
def fail : Input := ⟨2, 4, 2, 4, 1, 50, 50⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0209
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
  (hasMargin (v.bidPct) (100 * v.onFlag)) ∧ ((hasMargin (v.reservePct) (100 * v.onFlag)) ∧ (hasMargin (100 * v.baseMWh * v.onFlag + v.bidMWh * v.bidPct + v.reserveMWh * v.reservePct) (100 * v.maximum)))

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0209

#print axioms Audit.P0209.checked
