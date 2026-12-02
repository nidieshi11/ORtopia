import Init
namespace P0521
-- (8d): with the same parent threshold for all siblings, the least feasible
-- excess is the positive part of node cost minus that threshold.
theorem excess_iff {V : Type} (le : V → V → Prop) (zero : V)
    (add sub sup : V → V → V)
    (shift : ∀ c u eta, le c (add u eta) ↔ le (sub c eta) u)
    (joinLaw : ∀ a b u, le (sup a b) u ↔ le a u ∧ le b u)
    {N : Type} (cost parentThreshold excess : N → V) :
    (∀ n, le zero (excess n) ∧ le (cost n) (add (excess n) (parentThreshold n))) ↔
    (∀ n, le (sup zero (sub (cost n) (parentThreshold n))) (excess n)) := by
  constructor
  · intro orig n
    exact (joinLaw _ _ _).2 ⟨(orig n).1, (shift _ _ _).1 (orig n).2⟩
  · intro reform n
    obtain ⟨hz, hv⟩ := (joinLaw _ _ _).1 (reform n)
    exact ⟨hz, (shift _ _ _).2 hv⟩
end P0521
#print axioms P0521.excess_iff

