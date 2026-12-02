import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/07_energy_infrastructure/Stochastic-Electric-Vehicle-Fast-Charging-Facility-Deployment_TRE_2021/lean/Standard.lean
   Normalized LaTeX SHA-256: 7ca6f0402eb387ac9de58465f01853b4d4a50ec61a38796620a632b2a8bc78d0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  capacity : Int
  install : Int
  chargers : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L28
-- Scope: Charger count at a single candidate site (6). The binary installation choice gates the count through the supplied bound. This row uses whole chargers; the printed (6)–(10) impose nonnegativity without explicitly imposing integrality on the count.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.capacity ∧ 0 ≤ x.chargers ∧ (x.install = 0 ∨ x.install = 1)

def row (x : Input) : Prop :=
  x.chargers ≤ x.capacity * x.install

def pass : Input := { capacity := 4, install := 1, chargers := 4 }
def fail : Input := { capacity := 4, install := 0, chargers := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0493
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
  hasMargin (x.chargers) (x.capacity * x.install)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0493

#print axioms Audit.P0493.checked
