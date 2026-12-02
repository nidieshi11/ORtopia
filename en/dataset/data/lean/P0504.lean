import Init

-- Source module: ModelJudge.lean
section
namespace ModelJudge
set_option autoImplicit false

inductive Sense where
  | min | max
  deriving DecidableEq, Repr

/-- I is the common space of possible inputs, P the business decisions with
    their identities and units, and V the exact reported objective value.
    Each model owns its raw decision type, which may include private auxiliaries. -/
structure Model (I P V : Type) where
  Raw : I → Type
  accepts : I → Prop
  feasible : (i : I) → Raw i → Prop
  observe : (i : I) → Raw i → P
  value : (i : I) → Raw i → V
  sense : Sense

variable {I P V : Type}

/-- One *jointly* attainable pair (business plan, value), on a valid input. -/
def Attains (m : Model I P V) (i : I) (p : P) (v : V) : Prop :=
  m.accepts i ∧ ∃ x : m.Raw i, m.feasible i x ∧ m.observe i x = p ∧ m.value i x = v

/-- Strict equivalence under the supplied input, business and value contract.
    The separate domain test distinguishes rejection from valid infeasibility. -/
def Equivalent (a b : Model I P V) : Prop :=
  a.sense = b.sense ∧ (∀ i, a.accepts i ↔ b.accepts i) ∧
  ∀ i p v, Attains a i p v ↔ Attains b i p v

theorem attainsOfFeasible (m : Model I P V) (i : I) (x : m.Raw i)
    (hi : m.accepts i) (hx : m.feasible i x) :
    Attains m i (m.observe i x) (m.value i x) :=
  ⟨hi, x, hx, rfl, rfl⟩

/-- A solution map may reorder variables, remove or introduce auxiliaries,
    or depend on feasibility. It must preserve the actual plan AND its value. -/
def Transfers (a b : Model I P V) : Prop :=
  ∀ i, a.accepts i → ∀ x : a.Raw i, a.feasible i x →
    ∃ y : b.Raw i, b.feasible i y ∧ b.observe i y = a.observe i x ∧ b.value i y = a.value i x

theorem equivalentOfTransfers {a b : Model I P V}
    (sense : a.sense = b.sense) (domains : ∀ i, a.accepts i ↔ b.accepts i)
    (forward : Transfers a b) (backward : Transfers b a) : Equivalent a b := by
  refine ⟨sense, domains, ?_⟩
  intro i p v
  constructor
  · rintro ⟨hi, x, hx, hp, hv⟩
    obtain ⟨y, hy, hp', hv'⟩ := forward i hi x hx
    exact ⟨(domains i).mp hi, y, hy, hp'.trans hp, hv'.trans hv⟩
  · rintro ⟨hi, y, hy, hp, hv⟩
    obtain ⟨x, hx, hp', hv'⟩ := backward i hi y hy
    exact ⟨(domains i).mpr hi, x, hx, hp'.trans hp, hv'.trans hv⟩

/-- In the last two constructors, excluding one particular opposing raw
    assignment is insufficient: the witness excludes *every* possible lift. -/
inductive Difference (a b : Model I P V) : Type where
  | direction (h : a.sense ≠ b.sense)
  | refInput (i : I) (ha : a.accepts i) (hb : ¬ b.accepts i)
  | candInput (i : I) (hb : b.accepts i) (ha : ¬ a.accepts i)
  | refOnly (i : I) (x : a.Raw i) (ha : a.accepts i) (hf : a.feasible i x)
      (hn : ¬ Attains b i (a.observe i x) (a.value i x))
  | candOnly (i : I) (x : b.Raw i) (hb : b.accepts i) (hf : b.feasible i x)
      (hn : ¬ Attains a i (b.observe i x) (b.value i x))

theorem Difference.refutes {a b : Model I P V} (w : Difference a b) : ¬ Equivalent a b := by
  rintro ⟨hs, hd, pairs⟩
  cases w with
  | direction mismatch => exact mismatch hs
  | refInput i ha hb => exact hb ((hd i).mp ha)
  | candInput i hb ha => exact ha ((hd i).mpr hb)
  | refOnly i x hi hx reject =>
    exact reject ((pairs i _ _).mp (attainsOfFeasible a i x hi hx))
  | candOnly i x hi hx reject =>
    exact reject ((pairs i _ _).mpr (attainsOfFeasible b i x hi hx))

inductive Verdict (a b : Model I P V) : Type where
  | equivalent (proof : Equivalent a b)
  | different (witness : Difference a b)
  | unknown

inductive Status where
  | equivalent | different | unknown
  deriving Repr, DecidableEq

def Verdict.status {a b : Model I P V} : Verdict a b → Status
  | .equivalent _ => .equivalent
  | .different _ => .different
  | .unknown => .unknown

theorem Verdict.certified {a b : Model I P V} (result : Verdict a b) :
    (result.status = .equivalent → Equivalent a b) ∧
    (result.status = .different → ¬ Equivalent a b) := by
  cases result with
  | equivalent h => exact ⟨fun _ => h, by intro e; cases e⟩
  | different w =>
    constructor
    · intro e; cases e
    · exact fun _ => w.refutes
  | unknown => constructor <;> intro e <;> cases e

/-- Render the first verified discrepancy in the signed-off business
    coordinates. Formatting has no role in proving a verdict. -/
def Verdict.explain {a b : Model I P V} (result : Verdict a b)
    (input : I → String) (plan : P → String) (score : V → String) : String :=
  match result with
  | .unknown => "未决"
  | .equivalent _ => "已证等价"
  | .different (.direction _) => s!"已证不等价。优化方向不同，标准 {repr a.sense}，候选 {repr b.sense}"
  | .different (.refInput i _ _) => s!"已证不等价。仅标准接受输入 {input i}"
  | .different (.candInput i _ _) => s!"已证不等价。仅候选接受输入 {input i}"
  | .different (.refOnly i x _ _ _) =>
    s!"已证不等价。输入 {input i}，仅标准可实现方案 {plan (a.observe i x)} 与目标值 {score (a.value i x)} 的组合"
  | .different (.candOnly i x _ _ _) =>
    s!"已证不等价。输入 {input i}，仅候选可实现方案 {plan (b.observe i x)} 与目标值 {score (b.value i x)} 的组合"

/-- The comparison preserves the business identity of every optimum, ties
    included. The theorem below does not postulate that an optimum exists. -/
def BestAt [LE V] (m : Model I P V) (i : I) (p : P) (v : V) : Prop :=
  Attains m i p v ∧ ∀ q w, Attains m i q w →
    match m.sense with
    | .min => v ≤ w
    | .max => w ≤ v

theorem Equivalent.sameOptima [LE V] {a b : Model I P V} (h : Equivalent a b)
    (i : I) (p : P) (v : V) : BestAt a i p v ↔ BestAt b i p v := by
  rcases h with ⟨hs, _, pairs⟩
  simp only [BestAt, hs, pairs]

end ModelJudge
end

-- Source module: OutcomeModels.lean
section
/-! Turn projected feasible plans and their scores into the repository's
joint-attainment judgement. A plan can itself be a history-dependent policy. -/
namespace OutcomeModels
open ModelJudge
set_option autoImplicit false

variable {P V : Type}

/-- Both sides refer to the same model data, already fixed by the caller.
The relation still ranges over every business plan and score for those data. -/
def atInput (s : Sense) (r : P → V → Prop) : Model Unit P V where
  Raw _ := P × V
  accepts _ := True
  feasible _ pv := r pv.1 pv.2
  observe _ pv := pv.1
  value _ pv := pv.2
  sense := s

theorem ofIff (s : Sense) {a b : P → V → Prop}
    (preserves : ∀ p v, a p v ↔ b p v) :
    Equivalent (atInput s a) (atInput s b) :=
  equivalentOfTransfers rfl (fun _ => Iff.rfl)
    (fun _ _ x hx => ⟨x, (preserves x.1 x.2).mp hx, rfl, rfl⟩)
    (fun _ _ y hy => ⟨y, (preserves y.1 y.2).mpr hy, rfl, rfl⟩)

/-- Same attainable values alone can hide swapped business decisions. -/
theorem swappedPlansDetected :
    ¬ Equivalent (atInput .max (fun p v : Bool => v = p))
                 (atInput .max (fun p v : Bool => v = !p)) := by
  intro h
  have lhs : Attains (atInput .max (fun p v : Bool => v = p)) () true true :=
    ⟨True.intro, (true, true), rfl, rfl, rfl⟩
  obtain ⟨_, ⟨p,v⟩, hv, hp, hvalue⟩ := (h.2.2 () true true).mp lhs
  change v = !p at hv
  change p = true at hp
  change v = true at hvalue
  simp [hp, hvalue] at hv

end OutcomeModels
end

-- Source module: ReformulationCheck.lean
section
namespace ReformulationCheck

/- T is cumulative processing time by job type, resource sharing is built
into busyTime's incidence-restricted sum. Integer counts retain subtraction
and the nonnegative state test. All paths are indexed by sample and time. -/
abbrev Service (Job Ω Time R : Type) := Job → Ω → Time → R
abbrev Queues (Job Ω Time : Type) := Job → Ω → Time → Int

structure System (Job Resource Ω Time R Value : Type) where
  now : Time → R
  initial : Job → Ω → Int
  arrivals : Job → Ω → Time → Int
  completions : Job → Ω → R → Int
  renewalTime : Job → Ω → Int → R
  sumResource : Resource → (Job → R) → R
  sumWaiting : Resource → (Job → Int) → Int
  heavy : Resource → Prop
  regularFromZero : (Time → R) → Prop
  measurable : (Ω → R) → Prop
  idlingIncreases : (Time → R) → Time → Prop
  discountedScaledHolding : Queues Job Ω Time → Value

variable {J I Ω T R V : Type} [Sub R] [LE R] [LT R]

def idle (d : System J I Ω T R V) (s : Service J Ω T R) (i o t) :=
  d.now t - d.sumResource i (fun j => s j o t)

def queue (d : System J I Ω T R V) (s : Service J Ω T R) (j o t) :=
  d.initial j o + d.arrivals j o t - d.completions j o (s j o t)

def admissible (d : System J I Ω T R V) (s : Service J Ω T R)
    (idleness : I → Ω → T → R) (q : Queues J Ω T) : Prop :=
  (∀ j t, d.measurable (fun o => s j o t)) ∧
  (∀ j o, d.regularFromZero (s j o)) ∧
  (∀ i o, d.regularFromZero (idleness i o)) ∧
  (∀ j o t, 0 ≤ q j o t ∧
     d.renewalTime j o (d.completions j o (s j o t)) ≤ s j o t ∧
     s j o t < d.renewalTime j o (d.completions j o (s j o t) + 1)) ∧
  (∀ i, d.heavy i → ∀ o t, d.idlingIncreases (idleness i o) t ↔
     d.sumWaiting i (fun j => q j o t) = 0)

/-- Pinning a target discounted holding cost, the full balance formulation
and the policy-only formulation have exactly the same service allocations. -/
theorem equivalent (d : System J I Ω T R V) (s : Service J Ω T R) (value : V) :
    (∃ idleness q, (∀ i o t, idleness i o t = idle d s i o t) ∧
       (∀ j o t, q j o t = queue d s j o t) ∧
       admissible d s idleness q ∧ d.discountedScaledHolding q = value) ↔
    (admissible d s (idle d s) (queue d s) ∧ d.discountedScaledHolding (queue d s) = value) := by
  constructor
  · rintro ⟨idleness, q, hi, hq, rest⟩
    have hid : idleness = idle d s := funext fun i => funext fun o => funext (hi i o)
    have hstate : q = queue d s := funext fun j => funext fun o => funext (hq j o)
    subst idleness
    subst q
    exact rest
  · intro h
    exact ⟨idle d s, queue d s, fun _ _ _ => rfl, fun _ _ _ => rfl, h⟩

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {J I Ω T R V : Type} [Sub R] [LE R] [LT R]

def source (d : System J I Ω T R V) (p : Service J Ω T R) (v : V) : Prop :=
  ∃ idleness q, (∀ i o t, idleness i o t = idle d p i o t) ∧
    (∀ j o t, q j o t = queue d p j o t) ∧ admissible d p idleness q ∧ d.discountedScaledHolding q = v

def reconstructed (d : System J I Ω T R V) (p : Service J Ω T R) (v : V) : Prop :=
  admissible d p (idle d p) (queue d p) ∧ d.discountedScaledHolding (queue d p) = v

/-- Observe the entire sample-dependent cumulative service-time allocation by job class; minimize the discounted scaled holding cost. -/
theorem certified (d : System J I Ω T R V) :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (source d))
      (OutcomeModels.atInput .min (reconstructed d)) :=
  OutcomeModels.ofIff .min (fun p v => equivalent d p v)

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
