import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Drone-Relay-Charging-Network-Design_TRC_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: b31e9fc7d6301ea74c41f573a4ae982bd6b57f0d944f9d44420d1dd73aae4586
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  outgoing : Int
  incoming : Int
  enabled : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L23
-- Scope: Net flow at the destination i for a fixed hub-to-station commodity in (s,i). Incoming and outgoing are counts of selected arcs; the destination RHS is minus the binary activation.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.outgoing ∧
  0 ≤ x.incoming ∧
  (x.enabled = 0 ∨ x.enabled = 1)

def row (x : Input) : Prop :=
  x.outgoing - x.incoming = -x.enabled

def pass : Input := { outgoing := 0, incoming := 1, enabled := 1 }
def fail : Input := { outgoing := 1, incoming := 0, enabled := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0164
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.outgoing - x.incoming) (-x.enabled)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0164

#print axioms Audit.P0164.checked
