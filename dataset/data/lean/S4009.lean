import Lean

namespace ORtopia.S4009
/- Equations (3.4)–(3.5), source L4–48. applyG i x stands for G_i x;
   the first index of the word acts first. Candidate certificate: an invariant
   subset of the safe polyhedron P containing x. Nothing limits the length of a
   word or requires the invariant to have a finite polyhedral representation. -/
def run {I X : Type} (applyG : I → X → X) (x : X) : List I → X
  | [] => x
  | i :: word => run applyG (applyG i x) word

theorem robust_initial_graph {I X R : Type} (applyG : I → X → X)
    (P : X → Prop) (cost : X → R) (x : X) (v : R) :
    ((∀ word : List I, P (run applyG x word)) ∧ cost x = v) ↔
    (∃ invariant : X → Prop, invariant x ∧ (∀ y, invariant y → P y) ∧
      (∀ y, invariant y → ∀ i, invariant (applyG i y)) ∧ cost x = v) := by
  constructor
  · rintro ⟨feasible, hv⟩
    exact ⟨fun y => ∀ word, P (run applyG y word), feasible, fun _ hy => hy [],
      fun _ hy i word => hy (i :: word), hv⟩
  · rintro ⟨inv, hx, safe, closed, hv⟩
    refine ⟨?_, hv⟩
    clear hv
    intro word
    apply safe
    induction word generalizing x with
    | nil => exact hx
    | cons i _ ih =>
      exact ih (applyG i x) (closed x hx i)

#print axioms robust_initial_graph
end ORtopia.S4009
