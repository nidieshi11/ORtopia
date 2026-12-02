import Init
namespace P0522
-- Worst-case regret (7)-(8): a worst-case bound is exactly a bound
-- satisfied simultaneously by all admissible demand laws, without assuming
-- that an extremal demand law attains the supremum.
def Upper {D V : Type} (le : V → V → Prop) (admiss : D → Prop)
    (regret : D → V) (t : V) := ∀ d, admiss d → le (regret d) t

theorem robust_epigraph {P D V : Type} (le : V → V → Prop)
    (trans : ∀ a b c, le a b → le b c → le a c)
    (legal : P → Prop) (admiss : D → Prop) (regret : P → D → V)
    (worst : P → V)
    (upperBound : ∀ p, legal p → Upper le admiss (regret p) (worst p))
    (least : ∀ p, legal p → ∀ t, Upper le admiss (regret p) t → le (worst p) t)
    (p : P) (t : V) :
    (legal p ∧ le (worst p) t) ↔ (legal p ∧ Upper le admiss (regret p) t) := by
  constructor
  · rintro ⟨ok, h⟩
    exact ⟨ok, fun d hd => trans _ _ _ (upperBound p ok d hd) h⟩
  · rintro ⟨ok, bound⟩
    exact ⟨ok, least p ok t bound⟩
end P0522
#print axioms P0522.robust_epigraph

