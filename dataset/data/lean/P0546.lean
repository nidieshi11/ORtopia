import Init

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

/-! P0546. P denotes candidate treatment policies on observed histories, M
candidate causal models and F laws of finite-horizon interventional gains.
Both sides evaluate the *same* policy. The map to the law already includes
the discount and the intervention. Its integral, arithmetic (including any
endpoint conventions), finiteness and identifiability are supplied inputs. -/
namespace ReformulationCheck
set_option autoImplicit false
variable {P M F V : Type}

structure Problem (P M F V : Type) where
  observedPolicy : P → Prop
  law : P → M → F
  expected : F → V
  alpha : V
  finite : V → Prop
  identifiable : P → V → Prop

variable [LE V] [Mul V] [Add V] [Sub V] [OfNat V 1]

def report (d : Problem P M F V) (p : P) (lo hi v : V) : Prop :=
  v = d.alpha * lo + (1 - d.alpha) * hi ∧ d.finite v ∧ d.identifiable p v

/-- Characterize infimum and supremum separately by their order properties.
Neither has to be realized by a particular causal model. -/
def reference (d : Problem P M F V) (p : P) (v : V) : Prop :=
  d.observedPolicy p ∧ ∃ lo hi,
    (∀ m, lo ≤ d.expected (d.law p m)) ∧
    (∀ l, (∀ m, l ≤ d.expected (d.law p m)) → l ≤ lo) ∧
    (∀ m, d.expected (d.law p m) ≤ hi) ∧
    (∀ u, (∀ m, d.expected (d.law p m) ≤ u) → hi ≤ u) ∧
    report d p lo hi v

/-- Work over distinct attainable outcome laws, without their multiplicities. -/
def covers (d : Problem P M F V) (p : P) (l u : V) : Prop :=
  ∀ f, (∃ m, d.law p m = f) → l ≤ d.expected f ∧ d.expected f ≤ u

/-- The tightest enclosing gain interval, keeping *both* endpoints sharp. -/
def reformulated (d : Problem P M F V) (p : P) (v : V) : Prop :=
  d.observedPolicy p ∧ ∃ lo hi,
    covers d p lo hi ∧
    (∀ l u, covers d p l u → l ≤ lo ∧ hi ≤ u) ∧
    report d p lo hi v

theorem equivalent (d : Problem P M F V) (p : P) (v : V) :
    reference d p v ↔ reformulated d p v := by
  constructor
  · rintro ⟨hp, lo, hi, lower, greatest, upper, least, hv⟩
    refine ⟨hp, lo, hi, ?_, ?_, hv⟩
    · rintro _ ⟨m,rfl⟩
      exact ⟨lower m, upper m⟩
    · intro l u encloses
      exact ⟨greatest l (fun m => (encloses _ ⟨m,rfl⟩).1),
             least u (fun m => (encloses _ ⟨m,rfl⟩).2)⟩
  · rintro ⟨hp, lo, hi, bounds, tight, hv⟩
    have both := fun m => bounds (d.law p m) ⟨m,rfl⟩
    refine ⟨hp, lo, hi, fun m => (both m).1, ?_, fun m => (both m).2, ?_, hv⟩
    · intro l h
      refine (tight l hi ?_).1
      rintro _ ⟨m,rfl⟩
      exact ⟨h m, (both m).2⟩
    · intro u h
      refine (tight lo u ?_).2
      rintro _ ⟨m,rfl⟩
      exact ⟨(both m).1, h m⟩

end ReformulationCheck

namespace Judgement
open OutcomeModels ReformulationCheck
set_option autoImplicit false

theorem certified {P M F V : Type} [LE V] [Mul V] [Add V] [Sub V] [OfNat V 1]
    (d : Problem P M F V) :
    ModelJudge.Equivalent (atInput .max (reference d)) (atInput .max (reformulated d)) :=
  ofIff .max (equivalent d)

end Judgement
