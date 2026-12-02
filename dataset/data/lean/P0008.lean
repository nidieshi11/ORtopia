import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Diagnostic-Sample-And-Result-Transport_MSOM%EF%BC%88UTD-24%EF%BC%89_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 9c0b82eee1b084c40ec4cde53e3d0387bcb6b53186ab8660df53e42db99f62fa
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  flow : Nat
  stock : Nat
  bound : Nat
  visit : Nat
  deriving Repr

end Contract

-- P0008
-- Source: L44
-- Scope: One triggered transfer, equations L44–46. Nonnegative integral amounts, binary visit, and M bounding the preceding stock. The last inequality is written using addition.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.visit ≤ 1 ∧ x.stock ≤ x.bound

def row (x : Input) : Prop :=
  x.flow ≤ x.bound * x.visit ∧ x.flow ≤ x.stock ∧ x.stock ≤ x.flow + x.bound * (1 - x.visit)

def pass : Input :=
  { flow := 3, stock := 3, bound := 5, visit := 1 }

def fail : Input :=
  { flow := 2, stock := 3, bound := 5, visit := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0008
open Standard

/-- An inequality holds exactly when its unused capacity is nonnegative and balances both sides. -/
def hasMargin (use limit : Nat) : Prop := ∃ slack : Nat, 0 ≤ slack ∧ use + slack = limit

theorem hasMargin_spec (a b : Nat) : hasMargin a b ↔ a ≤ b := by
  constructor
  · rintro ⟨slack, hs, he⟩
    omega
  · intro h
    exact ⟨b - a, by omega, by omega⟩

/-- The same business assignment is observed on both sides; new slack witnesses are auxiliary. -/
def reformulated (x : Contract.Input) : Prop :=
  (hasMargin (x.flow) (x.bound * x.visit)) ∧ ((hasMargin (x.flow) (x.stock)) ∧ (hasMargin (x.stock) (x.flow + x.bound * (1 - x.visit))))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0008

#print axioms Audit.P0008.checked
