import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Airport-And-Airspace-Traffic-Scheduling_OR%EF%BC%88UTD-24%EF%BC%89_1998/lean/Standard.lean
   Normalized LaTeX SHA-256: af3ad8680644a7cf9e8573a038a3324056542cf3c66859f4ec6f4905217180c0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  upstreamNow : Int
  downstreamShifted : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L51
-- Scope: Sector traversal timing (5): downstream cumulative arrival at the shifted time t+l cannot precede the upstream cumulative arrival at t. Inputs are those two indexed binary values.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.upstreamNow = 0 ∨ x.upstreamNow = 1) ∧
  (x.downstreamShifted = 0 ∨ x.downstreamShifted = 1)

def row (x : Input) : Prop :=
  x.downstreamShifted ≤ x.upstreamNow

def pass : Input := { upstreamNow := 1, downstreamShifted := 0 }
def fail : Input := { upstreamNow := 0, downstreamShifted := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0071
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
  hasMargin (x.downstreamShifted) (x.upstreamNow)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0071

#print axioms Audit.P0071.checked
