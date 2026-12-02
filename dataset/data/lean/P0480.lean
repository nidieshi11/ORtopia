import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Koopman-Robust-Predictive-Control-For-Mixed-Platoons_TRC_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: a7ef7c34bb354f77c6da391fa6bead699f82db0611b6b65f0aac67102d3c98ea
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  lower : Int
  state : Int
  upper : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L14
-- Scope: One coordinate of the two-sided predicted-state restriction (50e). The reachable-set endpoint coordinates and state are represented in the same fixed scaling; the interval is nonempty.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.lower ≤ x.upper

def row (x : Input) : Prop :=
  x.lower ≤ x.state ∧ x.state ≤ x.upper

def pass : Input := { lower := -3, state := 5, upper := 5 }
def fail : Input := { lower := -3, state := 6, upper := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0480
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
  (hasMargin (x.lower) (x.state)) ∧ (hasMargin (x.state) (x.upper))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0480

#print axioms Audit.P0480.checked
