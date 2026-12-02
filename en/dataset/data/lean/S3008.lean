import Init

namespace S3008

/- Example 2. Transpose a coupling with equal marginals. A measure is
accessed only through its mass on the indicated measurable events. The law
of the cost X+Y, hence the integral of its distorted tail, is unchanged.
Borel rectangles and sum half-spaces are interpreted in the source model. -/
variable {X R : Type} [Add R] [LT R]
abbrev Mass (X R : Type) := (X → X → Prop) → R
def transpose (μ : Mass X R) : Mass X R := fun event => μ (fun x y => event y x)
def marginals (μ : Mass X R) (measurable : (X → Prop) → Prop) (uniform : (X → Prop) → R) :=
  ∀ a, measurable a → μ (fun x _ => a x) = uniform a ∧ μ (fun _ y => a y) = uniform a
def value (μ : Mass X R) (valueOf : X → R) (distort : R → R) (integral : (R → R) → R) :=
  integral (fun z => distort (μ (fun x y => z < valueOf x + valueOf y)))

theorem equivalent (μ : Mass X R) (measurable : (X → Prop) → Prop) (uniform : (X → Prop) → R)
  (valueOf : X → R) (distort : R → R) (integral : (R → R) → R) (v : R)
  (comm : ∀ a b : R, a+b=b+a) :
   (marginals μ measurable uniform ∧ value μ valueOf distort integral = v) ↔
   (marginals (transpose μ) measurable uniform ∧ value (transpose μ) valueOf distort integral = v) := by
  have tails (z : R) : (fun x y : X => z < valueOf y + valueOf x) =
      (fun x y => z < valueOf x + valueOf y) :=
    funext (fun x => funext (fun y => by rw [comm (valueOf y) (valueOf x)]))
  have hv : value (transpose μ) valueOf distort integral = value μ valueOf distort integral := by
    simp only [value,transpose,tails]
  rw [hv]
  constructor
  · rintro ⟨h,he⟩; exact ⟨fun a ha => ⟨(h a ha).2,(h a ha).1⟩,he⟩
  · rintro ⟨h,he⟩; exact ⟨fun a ha => ⟨(h a ha).2,(h a ha).1⟩,he⟩

theorem inverse (μ : Mass X R) : transpose (transpose μ) = μ := rfl
#print axioms inverse

#print axioms equivalent
end S3008

