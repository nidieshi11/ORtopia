import Lean

namespace ORtopia.S4010
/- Appendix A.3, Theorem 6, source L6–22. Store one integer per unordered pair
   of indices, including every diagonal entry. In particular there is no unit
   anchor, factor-integrality assumption, residual loss or finite coefficient
   bound. The rank test, PSD test, measurements, and linear objective receive
   the complete reconstructed matrix. -/
abbrev Mat (n : Nat) := Fin n → Fin n → Int
abbrev Upper (n : Nat) := (i j : Fin n) → i ≤ j → Int

def unpack {n : Nat} (u : Upper n) (i j : Fin n) : Int :=
  if h : i ≤ j then u i j h else u j i (by omega)
def pack {n : Nat} (x : Mat n) : Upper n := fun i j _ => x i j

theorem symmetric {n : Nat} (u : Upper n) (i j : Fin n) : unpack u i j = unpack u j i := by
  by_cases h : i = j
  · subst j; rfl
  · by_cases hle : i ≤ j
    · have hj : ¬ j ≤ i := by omega
      simp [unpack, hle, hj]
    · have hj : j ≤ i := by omega
      simp [unpack, hle, hj]

theorem expand_pack {n : Nat} (x : Mat n) (hs : ∀ i j, x i j = x j i) :
    unpack (pack x) = x := by
  funext i j
  by_cases h : i ≤ j
  · simp [unpack, pack, h]
  · simpa [unpack, pack, h] using hs j i

theorem triangular_graph {n : Nat} {M R : Type} (rank : Mat n → Nat)
    (psd : Mat n → Prop) (measurement : M → Mat n → R) (rhs : M → R)
    (obj : Mat n → R) (x : Mat n) (v : R) :
    ((∀ i j, x i j = x j i) ∧ psd x ∧ rank x ≤ 1 ∧
       (∀ m, measurement m x = rhs m) ∧ obj x = v) ↔
    (∃ u : Upper n, unpack u = x ∧ psd (unpack u) ∧ rank (unpack u) ≤ 1 ∧
       (∀ m, measurement m (unpack u) = rhs m) ∧ obj (unpack u) = v) := by
  constructor
  · rintro ⟨hs, rest⟩
    have he := expand_pack x hs
    exact ⟨pack x, he, he.symm ▸ rest⟩
  · rintro ⟨u, rfl, rest⟩
    exact ⟨symmetric u, rest⟩

#print axioms triangular_graph
end ORtopia.S4010
