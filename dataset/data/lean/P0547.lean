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

/-! P0547. The discounted occupation LP. S is the state index, A the index
of admissible state/action pairs, K the side budgets. V represents scalar
amounts. Work on summable occupation arrays where the balance sums may be
interchanged. Costs and budgets use the fixed input summation convention.
This is a redundancy result for the LP, not a policy-attainment theorem. -/
namespace ReformulationCheck
set_option autoImplicit false
variable {S A K V : Type}

structure LP (S A K V : Type) where
  sumS : (S → V) → V
  sumA : (A → V) → V
  summableS : (S → V) → Prop
  summableA : (A → V) → Prop
  initial : S → V                 -- delta at the given starting state
  origin : A → S → V              -- delta at a pair's departure state
  transition : A → S → V
  beta : V
  cost : A → V
  resource : K → A → V
  cap : K → V

variable [Mul V] [Sub V] [OfNat V 1]

def coefficient (d : LP S A K V) (a : A) (s : S) : V :=
  d.origin a s - d.beta * d.transition a s

def balance (d : LP S A K V) (z : A → V) (s : S) : V :=
  d.sumA (fun a => z a * coefficient d a s)

/-- Exact hypotheses on the fixed sums. In particular, no normalization
condition on z is assumed. Cancellation uses the nonzero factor 1 - beta. -/
structure MassLaws (d : LP S A K V) : Prop where
  start : d.summableS d.initial ∧ d.sumS d.initial = 1
  departure : ∀ a, d.summableS (d.origin a) ∧ d.sumS (d.origin a) = 1
  kernel : ∀ a, d.summableS (d.transition a) ∧ d.sumS (d.transition a) = 1
  scaleStates : ∀ r f, d.summableS f → d.sumS (fun s => r * f s) = r * d.sumS f
  difference : ∀ f g, d.summableS f → d.summableS g →
    d.summableS (fun s => f s - d.beta * g s) ∧
    d.sumS (fun s => f s - d.beta * g s) = d.sumS f - d.beta * d.sumS g
  interchange : ∀ z, d.summableA z → d.sumS (balance d z) =
    d.sumA (fun a => d.sumS (fun s => z a * coefficient d a s))
  scalePairs : ∀ z r, d.summableA z → d.sumA (fun a => z a * r) = d.sumA z * r
  mulOne : ∀ r : V, r * 1 = r
  oneMul : ∀ r : V, 1 * r = r
  cancel : ∀ t u : V, t * (1 - d.beta) = u * (1 - d.beta) → t = u

theorem normalized (d : LP S A K V) (laws : MassLaws d) (z : A → V)
    (hz : d.summableA z)
    (flow : ∀ s, balance d z s = (1 - d.beta) * d.initial s) :
    d.sumA z = 1 := by
  have row (a : A) :
      d.sumS (fun s => z a * coefficient d a s) = z a * (1 - d.beta) := by
    obtain ⟨hs,he⟩ := laws.difference _ _ (laws.departure a).1 (laws.kernel a).1
    unfold coefficient
    rw [laws.scaleStates _ _ hs, he, (laws.departure a).2, (laws.kernel a).2,
        laws.mulOne]
  have h := congrArg d.sumS (funext flow)
  rw [laws.interchange z hz, funext row, laws.scalePairs _ _ hz,
      laws.scaleStates _ _ laws.start.1, laws.start.2, laws.mulOne] at h
  apply laws.cancel
  rw [h, laws.oneMul]

variable [LE V] [OfNat V 0]

def restrictions (d : LP S A K V) (z : A → V) (v : V) : Prop :=
  d.summableA z ∧ (∀ a, 0 ≤ z a) ∧
  (∀ k, d.sumA (fun a => d.resource k a * z a) ≤ d.cap k) ∧
  v = d.sumA (fun a => d.cost a * z a)

def reference (d : LP S A K V) (z : A → V) (v : V) : Prop :=
  restrictions d z v ∧ (∀ s, balance d z s = (1 - d.beta) * d.initial s) ∧
  d.sumA z = 1

def reduced (d : LP S A K V) (z : A → V) (v : V) : Prop :=
  restrictions d z v ∧ ∀ s, balance d z s = (1 - d.beta) * d.initial s

theorem equivalent (d : LP S A K V) (laws : MassLaws d) (z : A → V) (v : V) :
    reference d z v ↔ reduced d z v := by
  constructor
  · exact fun h => ⟨h.1, h.2.1⟩
  · exact fun h => ⟨h.1, h.2, normalized d laws z h.1.1 h.2⟩

end ReformulationCheck

namespace Judgement
open OutcomeModels ReformulationCheck
set_option autoImplicit false

theorem certified {S A K V : Type} [Mul V] [Sub V] [OfNat V 1] [LE V] [OfNat V 0]
    (d : LP S A K V) (laws : MassLaws d) :
    ModelJudge.Equivalent (atInput .min (reference d)) (atInput .min (reduced d)) :=
  ofIff .min (equivalent d laws)

end Judgement
