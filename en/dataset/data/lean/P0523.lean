import Init
namespace P0523
-- The band (q,Q,S) can instead store the downward order size s=S-Q.
-- Rates and their objective functional use the original post-intervention level S.
theorem replace_upper_boundary {V C : Type} (le lt : V → V → Prop)
    (zero u d cap : V) (add sub : V → V → V)
    (restore : ∀ hi lo, add lo (sub hi lo) = hi)
    (cancel : ∀ lo amt, sub (add lo amt) lo = amt)
    (cost : V → V → V → C) (q Q : V) (v : C) :
    (∃ S, lt zero q ∧ le q Q ∧ lt Q S ∧ le S cap ∧ le q u ∧ le (sub S Q) d ∧ cost q Q S = v)
    ↔ (∃ s, lt zero q ∧ le q Q ∧ lt Q (add Q s) ∧ le (add Q s) cap ∧ le q u ∧ le s d ∧ cost q Q (add Q s) = v) := by
  constructor
  · rintro ⟨S,hq,hQ,hs,hc,hu,hd,hv⟩
    refine ⟨sub S Q, hq,hQ,?_,?_,hu,hd,?_⟩ <;> rw [restore] <;> assumption
  · rintro ⟨s,hq,hQ,hs,hc,hu,hd,hv⟩
    exact ⟨add Q s,hq,hQ,hs,hc,hu,by simpa only [cancel] using hd,hv⟩
end P0523
#print axioms P0523.replace_upper_boundary

