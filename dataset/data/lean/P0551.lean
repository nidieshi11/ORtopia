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

namespace ReformulationCheck
set_option autoImplicit false

/- P0551, Definition 3.2. Fix the initial law, information structure and
   transition kernel. S and T are the admissible private-history strategy
   spaces. G n is the expected mean payoff at the positive horizon n+1,
   so a threshold k denotes k+1. We prove no existence or convergence claim. -/
abbrev Tolerance (R : Type) [LT R] [OfNat R 0] := {e : R // 0 < e}

variable {S T R : Type} [LT R] [OfNat R 0] [LE R] [Sub R] [Add R]

abbrev Plan (S T R : Type) [LT R] [OfNat R 0] := Tolerance R → S × T

def uniform (G : Nat → S → T → R) (v : R) : Prop :=
  (∀ e : Tolerance R, ∃ s k, ∀ n, k ≤ n → ∀ t, v - e.val ≤ G n s t) ∧
  (∀ e : Tolerance R, ∃ t k, ∀ n, k ≤ n → ∀ s, G n s t ≤ v + e.val)

def separate (G : Nat → S → T → R) (p : Plan S T R) (v : R) : Prop :=
  (∀ e, ∃ k, ∀ n, k ≤ n → ∀ t, v - e.val ≤ G n (p e).1 t) ∧
  (∀ e, ∃ k, ∀ n, k ≤ n → ∀ s, G n s (p e).2 ≤ v + e.val)

/-- Keeping both strategy families visible introduces no restriction on the level.
    Each strategy depends on the tolerance, never on the later horizon or response. -/
theorem expose (G : Nat → S → T → R) (v : R) :
    uniform G v ↔ ∃ p, separate G p v := by
  constructor
  · rintro ⟨lo, hi⟩
    exact ⟨fun e => (Classical.choose (lo e), Classical.choose (hi e)),
      fun e => Classical.choose_spec (lo e), fun e => Classical.choose_spec (hi e)⟩
  · rintro ⟨p, lo, hi⟩
    exact ⟨fun e => ⟨(p e).1, lo e⟩, fun e => ⟨(p e).2, hi e⟩⟩

def joint (G : Nat → S → T → R) (p : Plan S T R) (v : R) : Prop :=
  ∃ cutoff : Tolerance R → Nat, ∀ e n, cutoff e ≤ n →
    (∀ t, v - e.val ≤ G n (p e).1 t) ∧ (∀ s, G n s (p e).2 ≤ v + e.val)

theorem equivalent (G : Nat → S → T → R) (p : Plan S T R) (v : R) :
    separate G p v ↔ joint G p v := by
  constructor
  · rintro ⟨lo, hi⟩
    refine ⟨fun e => max (Classical.choose (lo e)) (Classical.choose (hi e)), ?_⟩
    intro e n hn
    exact ⟨Classical.choose_spec (lo e) n (Nat.le_trans (Nat.le_max_left _ _) hn),
           Classical.choose_spec (hi e) n (Nat.le_trans (Nat.le_max_right _ _) hn)⟩
  · rintro ⟨cutoff, h⟩
    exact ⟨fun e => ⟨cutoff e, fun n hn => (h e n hn).1⟩,
           fun e => ⟨cutoff e, fun n hn => (h e n hn).2⟩⟩

theorem sameLevels (G : Nat → S → T → R) (v : R) :
    uniform G v ↔ ∃ p, joint G p v := by
  rw [expose]
  exact exists_congr (fun p => equivalent G p v)

end ReformulationCheck

namespace Judgement
open ReformulationCheck
set_option autoImplicit false

variable {S T R : Type} [LT R] [OfNat R 0] [LE R] [Sub R] [Add R]

/-- Both orientations of the common guaranteed level are preserved. -/
theorem certified (G : Nat → S → T → R) :
    ModelJudge.Equivalent (OutcomeModels.atInput .max (separate G))
                          (OutcomeModels.atInput .max (joint G)) :=
  OutcomeModels.ofIff .max (equivalent G)

theorem certifiedUpper (G : Nat → S → T → R) :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (separate G))
                          (OutcomeModels.atInput .min (joint G)) :=
  OutcomeModels.ofIff .min (equivalent G)

end Judgement
