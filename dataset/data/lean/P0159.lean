import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Fast-Charging-Bus-Fleet-Electrification_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 0d11e82038225319aefb9b9b145f21a661fda0b7703860dbff0c1e16974c9bb1
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  installed : Nat
  connectedA : Nat
  connectedB : Nat
  deriving Repr

end Contract

-- P0159
-- Source: L49
-- Scope: Power station linking (5) for one supply station and two possible charging sites. All installation and connection indicators are binary.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.installed ≤ 1 ∧ x.connectedA ≤ 1 ∧ x.connectedB ≤ 1

def row (x : Input) : Prop :=
  x.installed = x.connectedA + x.connectedB

def pass : Input :=
  { installed := 1, connectedA := 0, connectedB := 1 }

def fail : Input :=
  { installed := 1, connectedA := 1, connectedB := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0159
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.installed) (x.connectedA + x.connectedB)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0159

#print axioms Audit.P0159.checked
