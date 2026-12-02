import Lean

namespace ORtopia.S4007
/- Equations (7)–(8), L44–61. A finite-support observation law lists
   (observation, weight). Push this law through the posterior update H or
   evaluate the observation preimage of a belief event. Contributions are
   retained even when several observations lead to the same posterior. -/
def mass {X R : Type} [OfNat R 0] [Add R] (event : X → Bool) : List (X × R) → R
  | [] => 0
  | (x,p) :: xs => (if event x then p else 0) + mass event xs

def predict {Y Z R : Type} (H : Y → Z) (obs : List (Y × R)) : List (Z × R) :=
  obs.map (fun x => (H x.1, x.2))

theorem posterior_pushforward {Y Z R : Type} [OfNat R 0] [Add R]
    (H : Y → Z) (obs : List (Y × R)) (D : Z → Bool) :
    mass D (predict H obs) = mass (fun y => D (H y)) obs := by
  induction obs with
  | nil => rfl
  | cons pair xs ih =>
    cases pair
    simp only [predict, List.map_cons, mass] at *
    rw [ih]

theorem belief_kernel_graph {Y Z R : Type} [OfNat R 0] [Add R]
    (H : Y → Z) (obs : List (Y × R)) (D : Z → Bool) (p : R) :
    (∃ posteriorLaw, posteriorLaw = predict H obs ∧ mass D posteriorLaw = p) ↔
        mass (fun y => D (H y)) obs = p := by
  constructor
  · rintro ⟨_, rfl, hp⟩
    simpa only [posterior_pushforward] using hp
  · intro hp
    exact ⟨predict H obs, rfl, (posterior_pushforward H obs D).trans hp⟩

#print axioms belief_kernel_graph
end ORtopia.S4007
