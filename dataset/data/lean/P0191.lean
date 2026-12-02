import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Truck-Multi-Drone-Delivery_TRE_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 7937b9019050e37183b1b58b0c2aca1e3d9a8173211d40e1e4fdb2f4c91cfeb0
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  atTerminalNow : Nat
  atTerminalNext : Nat
  deriving Repr

end Contract

-- P0191
-- Source: L50
-- Scope: At two successive truck positions the terminal cannot be left after it has been reached. The two y indicators are binary.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.atTerminalNow ≤ 1 ∧ x.atTerminalNext ≤ 1

def row (x : Input) : Prop :=
  x.atTerminalNow ≤ x.atTerminalNext

def pass : Input :=
  { atTerminalNow := 0, atTerminalNext := 1 }

def fail : Input :=
  { atTerminalNow := 1, atTerminalNext := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0191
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
  hasMargin (x.atTerminalNow) (x.atTerminalNext)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0191

#print axioms Audit.P0191.checked
