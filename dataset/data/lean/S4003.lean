import Lean

namespace ORtopia.S4003
/-- Model lines 5–9: x is a feasible design; the domain type X contains exactly
    all feasible designs. Lifting its deterministic value to the graph preserves
    the attained optimum against every feasible competitor, queried or not. -/
theorem minimizing_design_graph {X R : Type} [LE R] (f : X → R) (x : X) (v : R) :
    (f x = v ∧ ∀ y : X, f x ≤ f y) ↔
    (∃ value : R, value = f x ∧ value = v ∧
      ∀ (y : X) (reported : R), reported = f y → value ≤ reported) := by
  constructor
  · rintro ⟨he, best⟩
    exact ⟨f x, rfl, he, fun y _ hr => hr.symm ▸ best y⟩
  · rintro ⟨_, rfl, he, bound⟩
    exact ⟨he, fun y => bound y (f y) rfl⟩

/- The outer black-box design model (lines 5–21) with distinct, deterministic
   queried points. Regard an observed transcript as fixed data, with queries
   drawn only from the feasible design domain X. An additional batch is modeled
   by a function Fin n → X; the batch return is a single vector of exact values. -/
theorem batch_graph {X R : Type} (f : X → R) (n : Nat) (x : Fin n → X)
    (requirement : (Fin n → R) → Prop) :
    ((∀ i j, x i = x j → i = j) ∧ requirement (fun i => f (x i))) ↔
    (∃ y : Fin n → R, (∀ i j, x i = x j → i = j) ∧
      (∀ i, y i = f (x i)) ∧ requirement y) := by
  constructor
  · intro h
    exact ⟨_, h.1, fun _ => rfl, h.2⟩
  · rintro ⟨y, hd, hy, hr⟩
    exact ⟨hd, by simpa only [show y = fun i => f (x i) from funext hy] using hr⟩

/-- The same transcript need not identify the outer optimum. f is zero everywhere;
    g is -1 at a feasible unqueried point and zero elsewhere. -/
theorem indistinguishable_queries {X : Type} [DecidableEq X]
    (tested : List X) (u : X) (missed : u ∉ tested) :
    ∃ f g : X → Int, (∀ x, x ∈ tested → f x = g x) ∧
      (∀ x, 0 ≤ f x) ∧ g u < 0 := by
  refine ⟨fun _ => 0, fun x => if x = u then -1 else 0, ?_, fun _ => Int.le_refl 0, ?_⟩
  · intro x hx
    have hxu : x ≠ u := fun e => missed (e ▸ hx)
    simp [hxu]
  · simp

#print axioms batch_graph
#print axioms minimizing_design_graph
#print axioms indistinguishable_queries
end ORtopia.S4003
