import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Batteries-And-Charging_TRD_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 84358f4fa7d66ad5f5d45141ae48036fcae3f0173f1bb53a4fd66c66ae057b31
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  arrive : Nat
  departPrev : Nat
  robustUse : Nat
  deriving Repr

end Contract

-- P0052
-- Source: L40
-- Scope: Battery arrival at a noninitial leg equals the previous departure energy minus robust leg consumption. Nonnegative integral kWh, rearranged to avoid truncated subtraction.

namespace Standard

abbrev Input := Contract.Input

def domain (_ : Input) : Prop :=
  True

def row (x : Input) : Prop :=
  x.arrive + x.robustUse = x.departPrev

def pass : Input :=
  { arrive := 7, departPrev := 11, robustUse := 4 }

def fail : Input :=
  { arrive := 8, departPrev := 11, robustUse := 4 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0052
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Nat) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Nat) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.arrive + x.robustUse) (x.departPrev)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0052

#print axioms Audit.P0052.checked
