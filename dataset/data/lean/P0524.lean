import Lean

namespace ORtopia.P0524
/- Bassamboo and Zeevi, Eqs. (2)–(5), model lines 17–25 and 64–84. For a fixed
   full-segment staffing plan, control and population process, B X and A X are
   evaluated at the same time. Eliminate Q(t)=Z(t)-BX(t) from abandonment,
   dynamic feasibility and cost without moving the expectation outside the
   control. T can include both time and sample-path coordinates. -/
theorem eliminate_queue {T I K R V : Type} [LE R] [OfNat R 0] [Sub R]
    (population occupied : T → I → R) (used : T → K → R) (staff : K → R)
    (admissible : (T → I → R) → Prop) (cost : (T → I → R) → V) (v : V) :
    (∃ q : T → I → R, (∀ t i, q t i = population t i - occupied t i) ∧
       (∀ t i, 0 ≤ q t i) ∧ (∀ t k, used t k ≤ staff k) ∧ admissible q ∧ cost q = v) ↔
    ((∀ t i, 0 ≤ population t i - occupied t i) ∧ (∀ t k, used t k ≤ staff k) ∧
      admissible (fun t i => population t i - occupied t i) ∧
      cost (fun t i => population t i - occupied t i) = v) := by
  constructor
  · rintro ⟨q, h, hrest⟩
    have he : q = fun t i => population t i - occupied t i :=
      funext fun t => funext (h t)
    simpa only [he] using hrest
  · intro h
    exact ⟨_, fun _ _ => rfl, h⟩

#print axioms eliminate_queue
end ORtopia.P0524
