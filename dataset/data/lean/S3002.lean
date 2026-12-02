import Init

namespace S3002

/- Section 2.2, event-indexed actions. At hospital release the binary row
selects exactly one base. Otherwise its index is empty: no base is selected.
Option Base encodes both branches; arbitrary base types are allowed. -/
variable {Base : Type}
def releaseRow (row : Base → Prop) :=
  ∃ b, row b ∧ ∀ c, row c → c = b
def matrixAction (release : Bool) (row : Base → Prop) :=
  if release then releaseRow row else ∀ c, ¬row c
def encoded (release : Bool) (row : Base → Prop) :=
  ∃ choice : Option Base, (choice.isSome = release) ∧
    ∀ c, row c ↔ choice = some c

theorem equivalent (release : Bool) (row : Base → Prop) :
    matrixAction release row ↔ encoded release row := by
  cases release with
  | false =>
    change (∀ c, ¬row c) ↔ _
    constructor
    · intro h
      exact ⟨none,rfl,fun c => ⟨fun hc => False.elim (h c hc),fun ha => by cases ha⟩⟩
    · rintro ⟨choice,flag,hr⟩
      cases choice with
      | none => intro c hc; exact Option.noConfusion ((hr c).mp hc)
      | some b => cases flag
  | true =>
    change releaseRow row ↔ _
    constructor
    · rintro ⟨b,hb,uniq⟩
      refine ⟨some b,rfl,fun c => ⟨fun hc => ?_, fun eq => ?_⟩⟩
      · rw [uniq c hc]
      · cases eq; exact hb
    · rintro ⟨choice,flag,hr⟩
      cases choice with
      | none => cases flag
      | some b =>
        exact ⟨b,(hr b).mpr rfl,fun c hc => (Option.some.inj ((hr c).mp hc)).symm⟩

/-- Lift the eventwise action correspondence to policies indexed by current
states. A target policy is not allowed to depend on the next event. -/
theorem policyGraph {State Value : Type} (release : State → Bool)
    (row : State → Base → Prop) (cost : (State → Base → Prop) → Value) (v : Value) :
    ((∀ s, matrixAction (release s) (row s)) ∧ cost row = v) ↔
    (∃ choice : State → Option Base, (∀ s, (choice s).isSome = release s) ∧
      (∀ s b, row s b ↔ choice s = some b) ∧ cost (fun s b => choice s = some b) = v) := by
  constructor
  · rintro ⟨ha,hv⟩
    have enc := fun s => (equivalent (release s) (row s)).mp (ha s)
    let choice := fun s => Classical.choose (enc s)
    have spec := fun s => Classical.choose_spec (enc s)
    have hrow : row = (fun s b => choice s = some b) :=
      funext (fun s => funext (fun b => propext ((spec s).2 b)))
    exact ⟨choice,fun s => (spec s).1,fun s => (spec s).2,hrow ▸ hv⟩
  · rintro ⟨choice,flag,hr,hv⟩
    have hrow : row = (fun s b => choice s = some b) :=
      funext (fun s => funext (fun b => propext (hr s b)))
    exact ⟨fun s => (equivalent _ _).mpr ⟨choice s,flag s,hr s⟩,hrow.symm ▸ hv⟩

#print axioms policyGraph
#print axioms equivalent
end S3002

