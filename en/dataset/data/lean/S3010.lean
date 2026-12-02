import Init

namespace S3010

/- The exercise indicator is true at most once per price/rate/variance path.
An equivalent encoding is an optional exercise date: none keeps expiry
without exercise. adapted is the source filtration test on the whole policy;
payoff includes the original discount and risk-neutral expectation. -/
variable {Ω Day R : Type}
noncomputable section
local instance (p : Prop) : Decidable p := Classical.propDecidable p
def once (a : Ω → Day → Prop) := ∀ w i j, a w i → a w j → i = j
def atDay (τ : Ω → Option Day) (w : Ω) (i : Day) := τ w = some i
noncomputable def exerciseDate (a : Ω → Day → Prop) (w : Ω) : Option Day := by
  exact if h : ∃ i, a w i then some (Classical.choose h) else none

theorem recover (a : Ω → Day → Prop) (h : once a) :
    atDay (exerciseDate a) = a := by
  funext w i
  apply propext
  unfold atDay exerciseDate
  by_cases he : ∃ j, a w j
  · rw [dif_pos he]
    constructor
    · intro eq
      have hj := Option.some.inj eq
      simpa only [←hj] using Classical.choose_spec he
    · intro hi
      exact congrArg some (h w _ _ (Classical.choose_spec he) hi)
  · rw [dif_neg he]
    constructor
    · intro e; cases e
    · intro hi; exact False.elim (he ⟨i,hi⟩)

theorem equivalent (a : Ω → Day → Prop) (adapted : (Ω → Day → Prop) → Prop)
  (payoff : (Ω → Day → Prop) → R) (v : R) :
  (once a ∧ adapted a ∧ payoff a = v) ↔
  (∃ τ : Ω → Option Day, atDay τ = a ∧ adapted (atDay τ) ∧ payoff (atDay τ) = v) := by
  constructor
  · rintro ⟨ho,ha,hv⟩
    have e := recover a ho
    exact ⟨exerciseDate a,e,e.symm ▸ ha,e.symm ▸ hv⟩
  · rintro ⟨τ,rfl,ha,hv⟩
    exact ⟨fun w i j hi hj => Option.some.inj (hi.symm.trans hj),ha,hv⟩

#print axioms equivalent
end
end S3010

