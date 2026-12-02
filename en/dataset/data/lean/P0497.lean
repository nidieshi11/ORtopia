import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Rich-Vehicle-Routing-With-Stochastic-Demands_TRB_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: 3a2c6fa074c93ef6c8b20e5ced87a199e348d2ac2bfe2ceb0321547c0e67bcca
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arriving : Int
  leaving : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L25
-- Scope: Constraint (21) at a depot shared across two consecutive modeled days for one vehicle. The integral totals count selected incoming arcs on the first day and outgoing arcs on the following day. This avoids any assumption about the post-horizon depot.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.arriving ∧ 0 ≤ x.leaving

def row (x : Input) : Prop :=
  x.arriving = x.leaving

def pass : Input := { arriving := 1, leaving := 1 }
def fail : Input := { arriving := 1, leaving := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0497
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.arriving) (x.leaving)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0497

#print axioms Audit.P0497.checked
