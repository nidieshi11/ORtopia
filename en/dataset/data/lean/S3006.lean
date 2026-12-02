import Init

namespace S3006

/- Eqs. (8),(9),(12),(65). Eliminate drift as a separate time process.
State, regulator and policy are retained. Feedback is a function of the
current state; histories are indexed by the same Brownian outcome. -/
variable {Time Ω State Action R : Type} [Add State] [Sub State]
structure Data (Time Ω State Action R : Type) where
  initial : State
  noise : Ω → Time → State
  integratedDrift : (Time → Action) → Time → State
  reflected : State → State
  presentCost : (Ω → Time → State) → (Ω → Time → Action) → R
  admissible : (State → Action) → Prop
  regulatorOK : (Ω → Time → State) → (Ω → Time → State) → Prop

theorem equivalent (d : Data Time Ω State Action R) (u : State → Action)
  (z y : Ω → Time → State) (v : R) :
  (∃ θ : Ω → Time → Action, (∀ w t, θ w t = u (z w t)) ∧
    d.admissible u ∧ d.regulatorOK z y ∧
    (∀ w t, z w t = d.initial + d.noise w t - d.integratedDrift (θ w) t + d.reflected (y w t)) ∧
    d.presentCost z θ = v) ↔
  (d.admissible u ∧ d.regulatorOK z y ∧
   (∀ w t, z w t = d.initial + d.noise w t -
       d.integratedDrift (fun s => u (z w s)) t + d.reflected (y w t)) ∧
   d.presentCost z (fun w t => u (z w t)) = v) := by
  constructor
  · rintro ⟨θ,hθ,hu,hy,hz,hv⟩
    have eq : θ = fun w t => u (z w t) := funext (fun w => funext (hθ w))
    cases eq
    exact ⟨hu,hy,hz,hv⟩
  · rintro ⟨hu,hy,hz,hv⟩
    exact ⟨_,fun _ _ => rfl,hu,hy,hz,hv⟩

#print axioms equivalent
end S3006

