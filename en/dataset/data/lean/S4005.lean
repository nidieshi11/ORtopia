import Lean

namespace ORtopia.S4005
/- Definition 2.1 (L6–24). For a fixed initial belief and positive epsilon,
   lo/hi are v−epsilon and v+epsilon. S and P are the given blind behavioral
   strategy types, not state-feedback strategies. The finite-horizon expected
   payoff g already includes the law induced by each strategy pair. -/
theorem split_uniform_guarantees {S P R : Type} [LE R] (g : Nat → S → P → R)
    (lo hi : R) :
    (∃ s p n, 0 < n ∧ ∀ N, n ≤ N → ∀ (s' : S) (p' : P),
        lo ≤ g N s p' ∧ g N s' p ≤ hi) ↔
    ((∃ s n, 0 < n ∧ ∀ N, n ≤ N → ∀ p' : P, lo ≤ g N s p') ∧
     (∃ p n, 0 < n ∧ ∀ N, n ≤ N → ∀ s' : S, g N s' p ≤ hi)) := by
  constructor
  · rintro ⟨s, p, n, hn, h⟩
    exact ⟨⟨s, n, hn, fun N t p' => (h N t s p').1⟩,
           ⟨p, n, hn, fun N t s' => (h N t s' p).2⟩⟩
  · rintro ⟨⟨s, a, ha, lower⟩, ⟨p, b, hb, upper⟩⟩
    refine ⟨s, p, max a b, ?_, ?_⟩
    · omega
    · intro N hN s' p'
      exact ⟨lower N (by omega) p', upper N (by omega) s'⟩

#print axioms split_uniform_guarantees
end ORtopia.S4005
