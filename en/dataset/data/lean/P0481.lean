import Lean.Elab.Tactic.Omega

/- Published reference formula and input declarations from
   https://github.com/nidieshi11/ORtopia-bench/blob/ffd7c464eb37590986eaab8d8d7cc7a07ed3609f/optimization_problem_sets/03_urban_road_transport/Electric-Bus-Charging-And-Power-Flexibility_TRE_2025/lean/Standard.lean
   Normalized LaTeX SHA-256: 11218355730a0c87b201722c7099413b05c0778a7d9d85d0328fd776f1ccef72
   Scope: the single registered row or conjunction below. -/

namespace Contract

structure Input where
  left : Int
  service : Int
  deadhead : Int
  right : Int
  bigM : Int
  link : Int
  deriving Repr

end Contract

namespace Standard

-- Source: L20
-- Scope: Time compatibility (9) for one pair of distinct bus trips. The first trip’s published end time, the next trip’s start time, service duration and deadhead duration share integer ticks; the binary link activates or relaxes the inequality using the supplied nonnegative M.
abbrev Input := Contract.Input

def domain (x : Input) : Prop :=
  0 ≤ x.left ∧ 0 ≤ x.service ∧ 0 ≤ x.deadhead ∧ 0 ≤ x.right ∧ 0 ≤ x.bigM ∧ (x.link = 0 ∨ x.link = 1)

def row (x : Input) : Prop :=
  x.left + x.service + x.deadhead ≤ x.right + x.bigM * (1 - x.link)

def pass : Input := { left := 9, service := 4, deadhead := 3, right := 15, bigM := 10, link := 0 }
def fail : Input := { left := 9, service := 4, deadhead := 3, right := 15, bigM := 10, link := 1 }

theorem accepts_example : domain pass ∧ row pass := by
  unfold domain row pass
  decide

theorem rejects_example : domain fail ∧ ¬ row fail := by
  unfold domain row fail
  decide

end Standard

namespace Audit.P0481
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
  hasMargin (x.left + x.service + x.deadhead) (x.right + x.bigM * (1 - x.link))

theorem checked (x : Contract.Input) :
    (Standard.domain x ∧ reformulated x) ↔ (Standard.domain x ∧ Standard.row x) := by
  simp only [reformulated, Standard.row, hasMargin_spec]

end Audit.P0481

#print axioms Audit.P0481.checked
