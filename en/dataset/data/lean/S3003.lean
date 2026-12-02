import Init

namespace S3003

/- Section 2: stable policies, common i.i.d. on-site service law, W = T − s̄.
Only the objective changes coordinates. The scalar law supplied to the proof
is the order-reflecting translation law of subtraction by a fixed constant. -/
variable {P R : Type} [LE R] [Sub R]
def minimizes (ok : P → Prop) (cost : P → R) (policy : P) :=
  ok policy ∧ ∀ q, ok q → cost policy ≤ cost q

theorem equivalent (ok : P → Prop) (system : P → R) (serviceMean : R)
    (translation : ∀ a b : R, a - serviceMean ≤ b - serviceMean ↔ a ≤ b)
    (p : P) :
    minimizes ok system p ↔
    minimizes ok (fun q => system q - serviceMean) p := by
  constructor
  · rintro ⟨hp,h⟩
    exact ⟨hp,fun q hq => (translation _ _).mpr (h q hq)⟩
  · rintro ⟨hp,h⟩
    exact ⟨hp,fun q hq => (translation _ _).mp (h q hq)⟩

theorem objectiveGraph (ok : P → Prop) (system : P → R) (serviceMean w : R) (p : P) :
  (∃ total, ok p ∧ total = system p ∧ w = total - serviceMean) ↔
  ok p ∧ w = system p - serviceMean := by
  constructor
  · rintro ⟨_,hp,rfl,hw⟩; exact ⟨hp,hw⟩
  · rintro ⟨hp,hw⟩; exact ⟨_,hp,rfl,hw⟩
#print axioms objectiveGraph

#print axioms equivalent
end S3003

