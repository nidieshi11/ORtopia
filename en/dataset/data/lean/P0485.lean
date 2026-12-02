import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/08_finance_business/Multiclass-Make-To-Order-Pricing-And-Lead-Times_MS%EF%BC%88UTD-24%EF%BC%89_2008/lean/Standard.lean
   Normalized LaTeX SHA-256: ca0a4776d15939a85c3b163a53499e2fa758182d553dd3bdb89adc76ef2a1e8d
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  weightA : Int
  weightB : Int
  bufferA : Int
  bufferB : Int
  boundary : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L28
-- Scope: Upper workload bound for two products. The workload weights and buffers are positive integral values in consistent units. The scalar is the boundary used for reflection; the stochastic path is outside this row.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 < x.weightA ∧ 0 < x.weightB ∧ 0 < x.bufferA ∧ 0 < x.bufferB ∧ 0 ≤ x.boundary

def row (x : Input) : Prop :=
  x.boundary = x.weightA * x.bufferA + x.weightB * x.bufferB

def pass : Input := { weightA := 2, weightB := 3, bufferA := 4, bufferB := 5, boundary := 23 }
def fail : Input := { weightA := 2, weightB := 3, bufferA := 4, bufferB := 5, boundary := 22 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0485
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.boundary) (x.weightA * x.bufferA + x.weightB * x.bufferB)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0485

#print axioms Audit.P0485.checked
