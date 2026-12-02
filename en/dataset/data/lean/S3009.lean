import Init

namespace S3009

/- Section 4.3, Eq. (1) at p=1. The transportation minimum is attained.
Replace the Wasserstein radius constraint by a coupling with fixed marginals
and cost within the same budget. The candidate law is not restricted to
being Gaussian. A fixed portfolio is used on both sides. -/
variable {Law Coupling R : Type} [LE R]
theorem equivalent (nominal candidate : Law) (radius v : R)
    (marginals : Coupling → Law → Law → Prop) (cost : Coupling → R)
    (distance : Law → Law → R) (risk : Law → R) (moment : Law → Prop)
    (attain : ∃ γ, marginals γ candidate nominal ∧ cost γ = distance candidate nominal)
    (least : ∀ γ, marginals γ candidate nominal → distance candidate nominal ≤ cost γ)
    (trans : ∀ a b c : R, a ≤ b → b ≤ c → a ≤ c) :
    (moment candidate ∧ distance candidate nominal ≤ radius ∧ risk candidate = v) ↔
    (∃ γ, moment candidate ∧ marginals γ candidate nominal ∧ cost γ ≤ radius ∧ risk candidate = v) := by
  constructor
  · rintro ⟨hm,hd,hv⟩
    obtain ⟨γ,hγ,he⟩ := attain
    exact ⟨γ,hm,hγ,he ▸ hd,hv⟩
  · rintro ⟨γ,hm,hγ,hc,hv⟩
    exact ⟨hm,trans _ _ _ (least γ hγ) hc,hv⟩

#print axioms equivalent
end S3009

