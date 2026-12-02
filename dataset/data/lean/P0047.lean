import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Dial-A-Ride-With-Passenger-Transfers_TRC_2023/lean/Standard.lean
   Normalized LaTeX SHA-256: 75beb1f23d01a1a404ca096ce94facc4e3c7be7f7b46cff0841063c36f64e18e
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  partyA : Nat
  partyB : Nat
  servedA : Nat
  servedB : Nat
  seats : Nat
  deriving Repr

end Contract

namespace Standard

-- Scope: Pickup load row for one vehicle, two pickup nodes and one possible outgoing arc per node. Demands and vehicle capacity are whole seats.
-- Source: L44
abbrev Input := Contract.Input

def domain (v : Input) : Prop :=
  v.servedA ≤ 1 ∧ v.servedB ≤ 1

def row (v : Input) : Prop :=
  v.partyA * v.servedA + v.partyB * v.servedB ≤ v.seats

def pass : Input := ⟨2, 3, 1, 1, 5⟩
def fail : Input := ⟨2, 3, 1, 1, 4⟩

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row
  decide

end Standard

namespace Audit.P0047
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
def reformulated (v : Contract.Input) : Prop :=
  hasMargin (v.partyA * v.servedA + v.partyB * v.servedB) (v.seats)

theorem checked (v : Contract.Input) :
    (Standard.domain v ∧ reformulated v) ↔ (Standard.domain v ∧ Standard.row v) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0047

#print axioms Audit.P0047.checked
