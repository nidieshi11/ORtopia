import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Plug-In-Hybrid-Delivery-Routing_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: 8d6b8b2f671f001cd3d68b8e8abbcc5ccf28ea72c0c4f5aaac2dfaf517a4cd10
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  demand : Int
  capacity : Int
  departingArcs : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L22
-- Scope: Subset capacity cut for one nonempty customer subset, using integer demand and positive capacity. With an integer arc count, count ≥ ceil(demand/capacity) iff demand ≤ count*capacity.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.demand ∧
  0 < x.capacity ∧
  0 ≤ x.departingArcs

def row (x : Input) : Prop :=
  x.demand ≤ x.departingArcs * x.capacity

def pass : Input := { demand := 7, capacity := 3, departingArcs := 3 }
def fail : Input := { demand := 7, capacity := 3, departingArcs := 2 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0182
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
  hasMargin (x.demand) (x.departingArcs * x.capacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0182

#print axioms Audit.P0182.checked
