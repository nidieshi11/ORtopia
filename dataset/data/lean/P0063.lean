import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/01_warehouse_logistics_supply_chain/Capacitated-Freight-Hub-Network-Design_OR%EF%BC%88UTD-24%EF%BC%89_2022/lean/Standard.lean
   Normalized LaTeX SHA-256: 16d30be78bebdc7206e240a1ae5dc470348e3a8e4f38e15bf0e61128af2f6825
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  volumeA : Nat
  volumeB : Nat
  assignA : Nat
  assignB : Nat
  capacity : Nat
  opened : Nat
  deriving Repr

end Contract

-- P0063
-- Source: L41
-- Scope: Hub capacity for two origins and one candidate hub. Integer outbound demand and capacity, binary assignments and opening.

namespace Standard

abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  x.assignA ≤ 1 ∧ x.assignB ≤ 1 ∧ x.opened ≤ 1

def row (x : Input) : Prop :=
  x.volumeA * x.assignA + x.volumeB * x.assignB ≤ x.capacity * x.opened

def pass : Input :=
  { volumeA := 3, volumeB := 2, assignA := 1, assignB := 1, capacity := 5, opened := 1 }

def fail : Input :=
  { volumeA := 3, volumeB := 2, assignA := 1, assignB := 1, capacity := 4, opened := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0063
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
  hasMargin (x.volumeA * x.assignA + x.volumeB * x.assignB) (x.capacity * x.opened)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0063

#print axioms Audit.P0063.checked
