import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/11_information_quantum_technology/Noise-Aware-Quantum-Circuit-Mapping_IJOC%EF%BC%88UTD-24%EF%BC%89_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: d7d61f780967d10fc37dfa33a757f3611eee547b92082e1774e9ed28219f01e4
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  occupies : Int
  goesFirst : Int
  goesSecond : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L46
-- Scope: One logical qubit and hardware site at a time with a successor layer. Specialize (1d) to two possible destination sites, including the stay transition.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.occupies = 0 ∨ x.occupies = 1) ∧
  (x.goesFirst = 0 ∨ x.goesFirst = 1) ∧
  (x.goesSecond = 0 ∨ x.goesSecond = 1)

def row (x : Input) : Prop :=
  x.occupies = x.goesFirst + x.goesSecond

def pass : Input := { occupies := 1, goesFirst := 0, goesSecond := 1 }
def fail : Input := { occupies := 1, goesFirst := 1, goesSecond := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0049
open Standard

/-- A balance can be enforced by separate lower and upper bounds. -/
def balanced (left right : Int) : Prop := left ≤ right ∧ right ≤ left

theorem balanced_spec (a b : Int) : balanced a b ↔ a = b := by
  unfold balanced
  omega

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  balanced (x.occupies) (x.goesFirst + x.goesSecond)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, balanced_spec]

end Audit.P0049

#print axioms Audit.P0049.checked
