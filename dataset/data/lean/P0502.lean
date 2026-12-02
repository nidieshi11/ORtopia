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

/- At a fixed observed epoch, Trip and Spare are the operating and standby
indices. Shock indexes between-epoch sample outcomes. Using functions of
Shock for the successor state keeps the same pre-observation action. -/
variable {Trip Spare Shock R : Type} [Add R] [Sub R] [Mul R] [Neg R] [LE R]
  [LT R] [OfNat R 0] [OfNat R 1] [Max R]

structure Epoch (Trip Spare Shock R : Type) where
  delta : R
  timeLeft : Spare → R
  scheduled : Trip → R
  reached : Shock → Trip → R
  clearingTime : Shock → Trip → R
  occupancyNext : Shock → Trip → R
  sumTrip : (Trip → R) → R
  sumSpare : (Spare → R) → R
  stageCharge : (Spare → Trip → Bool) → R
  expected : (Shock → R) → R
  continuation : (Trip → R) → (Trip → R) → (Spare → R) → (Spare → R) → R

def bit (b : Bool) : R := if b then 1 else 0

def allowed (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool) (u : Spare → Bool) : Prop :=
  (∀ n, d.sumSpare (fun m => bit (z m n)) ≤ 1) ∧
  ∀ m, d.sumTrip (fun n => bit (z m n)) ≤ bit (u m) ∧
    -(bit (u m)) < d.timeLeft m ∧ d.timeLeft m ≤ (d.timeLeft m + d.delta) * (1 - bit (u m))

def deviation (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool) (s n) :=
  (1 - d.sumSpare (fun m => bit (z m n))) * (d.scheduled n - d.reached s n)

def residual (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool) (_s : Shock) (m : Spare) :=
  (1 - d.sumTrip (fun n => bit (z m n))) * max (d.timeLeft m - d.delta) 0 +
  d.sumTrip (fun n => bit (z m n) * d.clearingTime _s n)

def retiringPosition (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool) (s m) :=
  d.sumTrip (fun n => bit (z m n) * d.reached s n)

def score (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool)
    (pos : Shock → Spare → R) :=
  d.stageCharge z + d.expected (fun s => d.continuation (deviation d z s)
    (d.occupancyNext s) (residual d z s) (pos s))

/-- For every action and continuation, the explicit successor location and
its eliminated form have the same Bellman action cost, including the printed
zero-location convention when a spare gets no assignment. -/
theorem equivalent (d : Epoch Trip Spare Shock R) (z : Spare → Trip → Bool)
    (u : Spare → Bool) (v : R) :
    (∃ pos, (∀ s m, pos s m = retiringPosition d z s m) ∧ allowed d z u ∧ score d z pos = v) ↔
    (allowed d z u ∧ score d z (retiringPosition d z) = v) := by
  constructor
  · rintro ⟨pos, hp, rest⟩
    have h : pos = retiringPosition d z := funext fun s => funext (hp s)
    subst pos
    exact rest
  · intro h
    exact ⟨retiringPosition d z, fun _ _ => rfl, h⟩

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {Trip Spare Shock R : Type} [Add R] [Sub R] [Mul R] [Neg R] [LE R]
  [LT R] [OfNat R 0] [OfNat R 1] [Max R]

def source (d : Epoch Trip Spare Shock R) (p : (Spare → Trip → Bool) × (Spare → Bool)) (v : R) : Prop :=
  ∃ pos, (∀ s m, pos s m = retiringPosition d p.1 s m) ∧
    allowed d p.1 p.2 ∧ score d p.1 pos = v

def reconstructed (d : Epoch Trip Spare Shock R) (p : (Spare → Trip → Bool) × (Spare → Bool)) (v : R) : Prop :=
  allowed d p.1 p.2 ∧ score d p.1 (retiringPosition d p.1) = v

/-- Observe the dispatch matrix and availability flags for the fixed epoch; minimize the same one-step Bellman cost. -/
theorem certified (d : Epoch Trip Spare Shock R) :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (source d))
      (OutcomeModels.atInput .min (reconstructed d)) :=
  OutcomeModels.ofIff .min (fun p v => equivalent d p.1 p.2 v)

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
