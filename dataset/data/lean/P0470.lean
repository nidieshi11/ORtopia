import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/06_unmanned_aerial_vehicles/Multi-Visit-Truck-Drone-Routing-With-Soft-Time-Windows_TRB_2024/lean/Standard.lean
   Normalized LaTeX SHA-256: 48f1936830736e63061c334731f926468818f59465df7afaf8f95f42a7995f5f
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  served : Int
  incoming : Int
  outgoing : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L33
-- Scope: Drone-service incidence (4) for one eligible customer and vehicle. Incoming and outgoing count all selected drone-only arcs at this node.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.served = 0 ∨ x.served = 1) ∧
  0 ≤ x.incoming ∧
  0 ≤ x.outgoing

def row (x : Input) : Prop :=
  2 * x.served ≤ x.incoming + x.outgoing

def pass : Input := { served := 1, incoming := 1, outgoing := 1 }
def fail : Input := { served := 1, incoming := 1, outgoing := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0470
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
  hasMargin (2 * x.served) (x.incoming + x.outgoing)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0470

#print axioms Audit.P0470.checked
