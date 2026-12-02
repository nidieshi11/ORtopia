import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/05_aviation_rail_maritime_ports/Airline-Network-Booking-Acceptance_MS%EF%BC%88UTD-24%EF%BC%89_1998/lean/Standard.lean
   Normalized LaTeX SHA-256: 84e6b49803588a2921891a472f974f189485819a760f17bd85ffb882882ee612
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  acceptFirst : Int
  acceptSecond : Int
  initialCapacity : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L11
-- Scope: Capacity feasibility for a positive-probability acceptance pattern on one leg and one itinerary using that leg in two periods. The two binary actions count accepted bookings.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  (x.acceptFirst = 0 ∨ x.acceptFirst = 1) ∧
  (x.acceptSecond = 0 ∨ x.acceptSecond = 1) ∧
  0 ≤ x.initialCapacity

def row (x : Input) : Prop :=
  x.acceptFirst + x.acceptSecond ≤ x.initialCapacity

def pass : Input := { acceptFirst := 1, acceptSecond := 0, initialCapacity := 1 }
def fail : Input := { acceptFirst := 1, acceptSecond := 1, initialCapacity := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0446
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
  hasMargin (x.acceptFirst + x.acceptSecond) (x.initialCapacity)

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0446

#print axioms Audit.P0446.checked
