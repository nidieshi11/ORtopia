import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Bike-Sharing-Rebalancing-Under-Uncertainty_TRB_2018/lean/Standard.lean
   Normalized LaTeX SHA-256: 631bb194cadb0f0af228c12a04ec27f6184c12b575f7da1f3745140ebdb00bd2
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  outbound : Int
  inbound : Int
  netDemand : Int
  shortage : Int
  excess : Int
  deriving Repr

end Contract

namespace Standard

-- Scope: Rebalancing bike balance at one node and scenario. Aggregate integral outbound and inbound flows; q is signed and shortfall/excess are nonnegative integers.
-- Source: L50
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  0 ≤ v.outbound ∧ 0 ≤ v.inbound ∧ 0 ≤ v.shortage ∧ 0 ≤ v.excess

def row (v : Input) : Prop :=
  v.outbound - v.inbound = v.netDemand + v.shortage - v.excess

def pass : Input := ⟨1, 4, -3, 0, 0⟩
def fail : Input := ⟨1, 4, -3, 1, 0⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

/-- Alternative formulation. Sum incoming bikes and target withdrawals on one side, outgoing bikes and excess on the other. -/
theorem alternative_iff (v : Input) (h : domain v) :
    row v ↔ (v.outbound + v.excess = v.inbound + v.netDemand + v.shortage) := by
  unfold domain at h
  unfold row
  omega

end Standard

namespace Audit.P0068
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (v : Contract.Input) : Prop :=
  balanced (v.outbound - v.inbound) (v.netDemand + v.shortage - v.excess)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0068

#print axioms Audit.P0068.checked
