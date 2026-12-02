import Lean

namespace ORtopia.S4002
/- Single-processor ASP, model lines 5–34. Each job carries its appointment, realized
   nonnegative duration and the next appointment (the final one is the dummy).
   cost evaluates the original underage/overage term from completion and next
   appointment. The pipeline is instantiated with a fixed admissible schedule,
   starting at zero; rates and distributions need not be independent across jobs. -/
structure Job where
  appointment : Int
  duration : Nat
  nextAppointment : Int

def completion (prev : Int) (j : Job) : Int :=
  max prev j.appointment + j.duration

def trace : Int → List Job → List Int → Prop
  | _, [], cs => cs = []
  | prev, j :: js, cs =>
      ∃ start finish tail, start = max j.appointment prev ∧
        finish = start + j.duration ∧ cs = finish :: tail ∧ trace finish js tail

def completions : Int → List Job → List Int
  | _, [] => []
  | prev, j :: js => completion prev j :: completions (completion prev j) js

theorem unique_completions (prev : Int) (js : List Job) (cs : List Int) :
    trace prev js cs ↔ cs = completions prev js := by
  induction js generalizing prev cs with
  | nil => rfl
  | cons j js ih =>
    have comm : max j.appointment prev = max prev j.appointment := by omega
    constructor
    · rintro ⟨start, finish, tail, hs, hf, hc, ht⟩
      rw [ih] at ht
      simp only [hs, hf, ht, hc, completions, completion, comm]
    · intro hc
      exact ⟨_, completion prev j, _, rfl, by simp [completion, comm], hc,
        (ih _ _).mpr rfl⟩

/-- The physical completions on every duration scenario determine the original
    realized penalty (including overtime). Their elimination preserves its expectation. -/
theorem appointment_cost_graph {Ω R : Type} (jobs : Ω → List Job)
    (cost : Ω → List Int → R) (expect : (Ω → R) → R) (v : R) :
    (∃ cs : Ω → List Int, (∀ w, trace 0 (jobs w) (cs w)) ∧
        expect (fun w => cost w (cs w)) = v) ↔
      expect (fun w => cost w (completions 0 (jobs w))) = v := by
  constructor
  · rintro ⟨cs, ht, hv⟩
    have heq : cs = fun w => completions 0 (jobs w) :=
      funext fun w => (unique_completions _ _ _).mp (ht w)
    simpa only [heq] using hv
  · intro hv
    exact ⟨_, fun w => (unique_completions _ _ _).mpr rfl, hv⟩

#print axioms appointment_cost_graph
end ORtopia.S4002
