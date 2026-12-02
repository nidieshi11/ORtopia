import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Dispatch-And-Terminal-Charging_TRC_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 321c29a41e6cc7eb77864321cf3c062a3e786ec056ab5446372c4649b78dfc70
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  target : Int
  dispatchFlags : Int
  deviation : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L36
-- Scope: Symmetric service-count deviation for one bus line k in the current scheduling period. DispatchFlags is the sum of service flags kappa across departure positions h; target denotes S_k, on integer inputs.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.target ∧
  0 ≤ x.dispatchFlags ∧
  0 ≤ x.deviation

def row (x : Input) : Prop :=
  -x.deviation ≤ x.target - x.dispatchFlags ∧ x.target - x.dispatchFlags ≤ x.deviation

def pass : Input := { target := 2, dispatchFlags := 5, deviation := 3 }
def fail : Input := { target := 2, dispatchFlags := 5, deviation := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0114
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
  (hasMargin (-x.deviation) (x.target - x.dispatchFlags)) ∧ (hasMargin (x.target - x.dispatchFlags) (x.deviation))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0114

#print axioms Audit.P0114.checked
