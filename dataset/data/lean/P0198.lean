import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/12_general_optimization_network_modeling/Low-Diameter-Network-Clustering_IJOC%EF%BC%88UTD-24%EF%BC%89_2026/lean/Standard.lean
   Normalized LaTeX SHA-256: a22f353f793de0228cb124deb3454456901497c2f57fa52ec130bad8560b8404
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  setA : Int
  setB : Int
  setC : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L41
-- Scope: Partition constraint (2b) at one vertex that belongs to exactly three admissible sets. Each flag selects the corresponding set.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.setA = 0 ∨ x.setA = 1) ∧
  (x.setB = 0 ∨ x.setB = 1) ∧
  (x.setC = 0 ∨ x.setC = 1)

def row (x : Input) : Prop :=
  x.setA + x.setB + x.setC = 1

def pass : Input := { setA := 0, setB := 1, setC := 0 }
def fail : Input := { setA := 1, setB := 1, setC := 0 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0198
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.setA + x.setB + x.setC) (1)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0198

#print axioms Audit.P0198.checked
