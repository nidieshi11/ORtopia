import Init
namespace P0520
-- Master (12)-(14). Plans are the already-enumerated feasible node plans.
-- Binary rows with sum one are represented by Bool indicators with a unique true entry.
def OneHot {N J : Type} (w : N → J → Bool) : Prop :=
  ∀ n, ∃ j, w n j = true ∧ ∀ k, w n k = true → k = j

def ByIndex {N J Cost : Type} (allowed : N → J → Prop)
    (eval : (N → J) → Cost) (v : Cost) : Prop :=
  ∃ pick, (∀ n, allowed n (pick n)) ∧ eval pick = v

def ByIndicators {N J Cost : Type} (allowed : N → J → Prop)
    (eval : (N → J) → Cost) (v : Cost) : Prop :=
  ∃ w : N → J → Bool, OneHot w ∧
    (∀ n j, w n j = true → allowed n j) ∧
    ∀ pick : N → J, (∀ n, w n (pick n) = true) → eval pick = v

theorem selectors_iff {N J Cost : Type} (allowed : N → J → Prop)
    (eval : (N → J) → Cost) (v : Cost) :
    ByIndicators allowed eval v ↔ ByIndex allowed eval v := by
  let _ := Classical.typeDecidableEq J
  constructor
  · rintro ⟨w, unique, ok, cost⟩
    let pick := fun n => Classical.choose (unique n)
    have chosen (n : N) : w n (pick n) = true := (Classical.choose_spec (unique n)).1
    exact ⟨pick, fun n => ok n _ (chosen n), cost pick chosen⟩
  · rintro ⟨pick, ok, cost⟩
    let w : N → J → Bool := fun n j => decide (j = pick n)
    have hit (n : N) (j : J) : w n j = true ↔ j = pick n := by simp [w]
    refine ⟨w, fun n => ⟨pick n, (hit n _).2 rfl, fun k hk => (hit n k).1 hk⟩, ?_, ?_⟩
    · intro n j h
      rw [(hit n j).1 h]
      exact ok n
    · intro pick' h
      have eq : pick' = pick := funext (fun n => (hit n _).1 (h n))
      simpa only [eq] using cost
end P0520
#print axioms P0520.selectors_iff

