import Init

namespace S3001

/- Equations (2)–(6). The current purchase x is chosen before the draw.
A second formulation carries next-port fuel as an auxiliary function of the draw.
The expectation and next-stage value are fixed, not approximated on a grid. -/
variable {R Ω : Type} [LE R] [Add R] [Sub R] [Mul R] [OfNat R 0]
structure Port (R Ω : Type) where
  fuel : R
  capacity : R
  maxBurn : R
  price : R
  burn : Ω → R
  nextPrice : Ω → R
  expect : (Ω → R) → R
  continuation : R → R → R

def feasible (d : Port R Ω) (x : R) :=
  (0 : R) ≤ x ∧ d.maxBurn - d.fuel ≤ x ∧ x ≤ d.capacity - d.fuel

def direct (d : Port R Ω) (x v : R) :=
  feasible d x ∧ v = d.price * x + d.expect (fun ω =>
    d.continuation (d.nextPrice ω) (d.fuel + x - d.burn ω))

def lifted (d : Port R Ω) (x v : R) :=
  ∃ balance : Ω → R, (∀ ω, balance ω = d.fuel + x - d.burn ω) ∧
    feasible d x ∧ v = d.price * x + d.expect (fun ω =>
      d.continuation (d.nextPrice ω) (balance ω))

theorem equivalent (d : Port R Ω) (x v : R) : direct d x v ↔ lifted d x v := by
  constructor
  · intro h
    exact ⟨_, fun _ => rfl, h⟩
  · rintro ⟨b,hb,hx,hv⟩
    have h := funext hb
    exact ⟨hx, by simpa [h] using hv⟩

#print axioms equivalent
end S3001

