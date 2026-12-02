import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Competitive-Multimodal-Freight-Service-Pricing_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 6554ff6e9b5545c233ee5ac7936f1fd3d513c0834e494a3e43e8401cabaad459
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  pathFlow : Nat
  outside : Nat
  competitor : Nat
  competitive : Nat
  demand : Nat
  deriving Repr

end Contract

-- P0028
-- Source: L46
-- Scope: Commodity conservation on one operator path, with an outside option and a competitive alternative available only for a competitive commodity. Integral flow slice. The absent competitive flow is represented by zero.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.competitive ≤ 1 ∧ 0 < x.demand ∧
  x.pathFlow ≤ x.demand ∧ x.outside ≤ x.demand ∧ x.competitor ≤ x.demand ∧
  (x.competitive = 0 → x.competitor = 0)

def row (x : Input) : Prop :=
  x.pathFlow + x.outside + x.competitive * x.competitor = x.demand

def pass : Input :=
  { pathFlow := 2, outside := 3, competitor := 1, competitive := 1, demand := 6 }

def fail : Input :=
  { pathFlow := 2, outside := 3, competitor := 1, competitive := 1, demand := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0028
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.pathFlow + x.outside + x.competitive * x.competitor) (x.demand)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0028

#print axioms Audit.P0028.checked
