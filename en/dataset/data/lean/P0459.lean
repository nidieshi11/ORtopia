import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Stochastic-Request-Acceptance-And-Vehicle-Routing_TS_2019/lean/Standard.lean
   Normalized LaTeX SHA-256: b4d06cd5cf038098eace1cdffc144bf4414aed4fd730c0452464b5a88fd76b27
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  firstAccepted : Nat
  secondAccepted : Nat
  reward : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Immediate reward for two distinct new customers equals the cardinality of the accepted subset, regardless of the chosen next location. Two acceptance decisions are binary.
-- Source: L96
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.firstAccepted ≤ 1 ∧ v.secondAccepted ≤ 1

def row (v : Input) : Prop :=
  v.reward = v.firstAccepted + v.secondAccepted

def pass : Input := ⟨1, 0, 1⟩
def fail : Input := ⟨1, 0, 2⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0459
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.reward) (v.firstAccepted + v.secondAccepted)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0459

#print axioms Audit.P0459.checked
