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

/-! P0560, both normal forms. Instantiate payoff with either the Abel
    expectation at a fixed λ or the Cesàro expectation at a fixed n.
    S and T are all admissible behavioral strategies at the same initial
    state. The assumptions give the *inner* bounds only, never minimax equality. -/
namespace ReformulationCheck
set_option autoImplicit false

structure Game (S T V : Type) where
  payoff : S → T → V
  le : V → V → Prop
  trans : ∀ {x y z}, le x y → le y z → le x z
  lo : S → V
  hi : T → V
  lower : ∀ s t, le (lo s) (payoff s t)
  greatest : ∀ s x, (∀ t, le x (payoff s t)) → le x (lo s)
  upper : ∀ s t, le (payoff s t) (hi t)
  least : ∀ t x, (∀ s, le (payoff s t) x) → le (hi t) x

variable {S T V : Type} (G : Game S T V)

/-- sup_s inf_t and inf_t sup_s must both be v. -/
def nested (v : V) : Prop :=
  (∀ s, G.le (G.lo s) v) ∧
  (∀ z, (∀ s, G.le (G.lo s) z) → G.le v z) ∧
  (∀ t, G.le v (G.hi t)) ∧
  (∀ z, (∀ t, G.le z (G.hi t)) → G.le z v)

def floorLevel (z : V) : Prop := ∃ s, ∀ t, G.le z (G.payoff s t)
def ceilingLevel (z : V) : Prop := ∃ t, ∀ s, G.le (G.payoff s t) z

/-- No inner extremum operator occurs in these four constraints. -/
def security (v : V) : Prop :=
  (∀ z, floorLevel G z → G.le z v) ∧
  (∀ b, (∀ z, floorLevel G z → G.le z b) → G.le v b) ∧
  (∀ z, ceilingLevel G z → G.le v z) ∧
  (∀ b, (∀ z, ceilingLevel G z → G.le b z) → G.le b v)

theorem lowerCuts (b : V) :
    (∀ s, G.le (G.lo s) b) ↔ (∀ z, floorLevel G z → G.le z b) := by
  constructor
  · rintro h z ⟨s, hs⟩
    exact G.trans (G.greatest s z hs) (h s)
  · exact fun h s => h _ ⟨s, G.lower s⟩

theorem upperCuts (b : V) :
    (∀ t, G.le b (G.hi t)) ↔ (∀ z, ceilingLevel G z → G.le b z) := by
  constructor
  · rintro h z ⟨t, ht⟩
    exact G.trans (h t) (G.least t z ht)
  · exact fun h t => h _ ⟨t, fun s => G.upper s t⟩

theorem commonValue (v : V) : nested G v ↔ security G v := by
  constructor
  · rintro ⟨a,b,c,d⟩
    exact ⟨(lowerCuts G v).mp a, fun x hx => b x ((lowerCuts G x).mpr hx),
           (upperCuts G v).mp c, fun x hx => d x ((upperCuts G x).mpr hx)⟩
  · rintro ⟨a,b,c,d⟩
    exact ⟨(lowerCuts G v).mpr a, fun x hx => b x ((lowerCuts G x).mp hx),
           (upperCuts G v).mpr c, fun x hx => d x ((upperCuts G x).mp hx)⟩

/-- The first coordinate is the actual profile payoff, the second the
    game value. There is no claim that an arbitrary profile attains v. -/
def graph (value : V → Prop) (p : S × T) (score : V × V) : Prop :=
  score.1 = G.payoff p.1 p.2 ∧ value score.2

theorem equivalent (p : S × T) (score : V × V) :
    graph G (nested G) p score ↔ graph G (security G) p score :=
  and_congr Iff.rfl (commonValue G score.2)

end ReformulationCheck

namespace Judgement
open ReformulationCheck

variable {S T V : Type} (G : Game S T V)

theorem certified :
    ModelJudge.Equivalent (OutcomeModels.atInput .max (graph G (nested G)))
      (OutcomeModels.atInput .max (graph G (security G))) :=
  OutcomeModels.ofIff .max (ReformulationCheck.equivalent G)

theorem certifiedUpper :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (graph G (nested G)))
      (OutcomeModels.atInput .min (graph G (security G))) :=
  OutcomeModels.ofIff .min (ReformulationCheck.equivalent G)

end Judgement
