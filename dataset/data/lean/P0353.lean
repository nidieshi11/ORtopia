import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Multi-Mode-Rail-Express-Planning_TRE_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 321cfcb5c8b03bc3b8524fc0b4ee09e53c1adad6c50a81254d5058264c30d973
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  assigned : Int
  orderTime : Int
  trainTime : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L66
-- Scope: Train-order compatibility (7) at one eligible mode-1 or mode-2 train. When the assignment flag is set, the order start cannot exceed the train time, using positive integer times.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.assigned = 0 ∨ x.assigned = 1) ∧
  0 < x.orderTime ∧
  0 < x.trainTime

def row (x : Input) : Prop :=
  x.assigned * (x.orderTime - x.trainTime) ≤ 0

def pass : Input := { assigned := 1, orderTime := 4, trainTime := 5 }
def fail : Input := { assigned := 1, orderTime := 6, trainTime := 5 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0353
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
  hasMargin (x.assigned * (x.orderTime - x.trainTime)) (0)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0353

#print axioms Audit.P0353.checked
