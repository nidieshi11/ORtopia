import Init

namespace S3004

/- Eq. (15c–f). Replace two pointwise capacity rows by a common
auxiliary peak envelope at each location; directional headways stay distinct.
The max law is the defining upper-bound property of the scalar maximum. -/
variable {X R : Type} [LE R] [Mul R]
structure Data (X R : Type) where
  pick : X → R
  drop : X → R
  cap : R
  low : R
  high : R
  trunk : R
  maximum : R → R → R
structure Plan (X R : Type) where
  spacing : X → R
  pickupHeadway : X → R
  dropHeadway : X → R
  stopSpacing : X → X → R
def loads (d : Data X R) (p : Plan X R) (x : X) :=
  (d.pick x * p.spacing x * p.pickupHeadway x,
   d.drop x * p.spacing x * p.dropHeadway x)
def windows (d : Data X R) (p : Plan X R) :=
  ∀ x, d.low ≤ p.pickupHeadway x ∧ p.pickupHeadway x ≤ d.high ∧
       d.low ≤ p.dropHeadway x ∧ d.trunk ≤ p.dropHeadway x ∧ p.dropHeadway x ≤ d.high

theorem equivalent (d : Data X R) (p : Plan X R) (cost : Plan X R → R) (v : R)
  (maxLaw : ∀ a b c, d.maximum a b ≤ c ↔ a ≤ c ∧ b ≤ c) :
  (windows d p ∧ (∀ x, (loads d p x).1 ≤ d.cap ∧ (loads d p x).2 ≤ d.cap) ∧ cost p = v) ↔
  (∃ peak : X → R, (∀ x, peak x = d.maximum (loads d p x).1 (loads d p x).2) ∧
    windows d p ∧ (∀ x, peak x ≤ d.cap) ∧ cost p = v) := by
  constructor
  · rintro ⟨hw,hl,hv⟩
    exact ⟨_,fun _ => rfl,hw,fun x => (maxLaw _ _ _).mpr (hl x),hv⟩
  · rintro ⟨peak,eq,hw,hl,hv⟩
    refine ⟨hw,fun x => (maxLaw _ _ _).mp ?_,hv⟩
    rw [←eq x]; exact hl x

#print axioms equivalent
end S3004

