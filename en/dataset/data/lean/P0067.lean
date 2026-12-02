import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Store-Delivery-Dispatch-And-Routing_MSOM%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: c12c567faaef2044b5fe5cf86d66636f37e017af9d1b45204b2a03308facdbbf
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  priorArrival : Int
  service : Int
  travel : Int
  arrival : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L45
-- Scope: Arrival-time recurrence (D2) on one successive customer pair, with integer travel and service times.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.priorArrival ∧
  0 ≤ x.service ∧
  0 ≤ x.travel ∧
  0 ≤ x.arrival

def row (x : Input) : Prop :=
  x.arrival = x.priorArrival + x.service + x.travel

def pass : Input := { priorArrival := 4, service := 2, travel := 3, arrival := 9 }
def fail : Input := { priorArrival := 4, service := 2, travel := 3, arrival := 7 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0067
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.arrival) (x.priorArrival + x.service + x.travel)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0067

#print axioms Audit.P0067.checked
