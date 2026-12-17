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

/-! P0556. Replace the exact-cover rows by assignment to an owner route.
The route catalogue consists of the feasible elementary routes. K indexes
the cuts in force, including the case of no cuts. The exit counts include
arcs back to the depot. Route costs come from the fixed restocking recursion. -/
namespace ReformulationCheck
set_option autoImplicit false

variable {R : Type}

def distinct : List R → Prop
  | [] => True
  | r :: rs => r ∉ rs ∧ distinct rs

/-- Sum of binary indicators along a catalogue of routes. -/
def count (f : R → Bool) : List R → Nat
  | [] => 0
  | r :: rs => if f r then count f rs + 1 else count f rs

theorem zeroCount (f : R → Bool) (rs : List R) :
    count f rs = 0 ↔ ∀ q, q ∈ rs → f q ≠ true := by
  induction rs with
  | nil => simp [count]
  | cons r rs ih =>
    by_cases hr : f r = true
    · simp [count, hr]
    · simp [count, hr, ih]

theorem oneCount (f : R → Bool) (rs : List R) (hd : distinct rs) :
    count f rs = 1 ↔
      ∃ r, r ∈ rs ∧ f r = true ∧ ∀ q, q ∈ rs → f q = true → q = r := by
  induction rs with
  | nil => simp [count]
  | cons r rs ih =>
    rcases hd with ⟨fresh, tail⟩
    by_cases hr : f r = true
    · rw [count, if_pos hr, Nat.succ.injEq, zeroCount]
      constructor
      · intro none
        refine ⟨r, List.mem_cons_self _ _, hr, ?_⟩
        intro q member hit
        rcases List.mem_cons.mp member with eq | rest
        · exact eq
        · exact False.elim (none q rest hit)
      · rintro ⟨s, _, _, only⟩ q member hit
        have eq := only r (List.mem_cons_self _ _) hr
        have eq' := only q (List.mem_cons.mpr (Or.inr member)) hit
        exact fresh ((eq'.trans eq.symm) ▸ member)
    · rw [count, if_neg hr, ih tail]
      constructor
      · rintro ⟨s, mem, hit, only⟩
        refine ⟨s, List.mem_cons.mpr (Or.inr mem), hit, ?_⟩
        intro q member hq
        rcases List.mem_cons.mp member with eq | rest
        · exact False.elim (hr (eq ▸ hq))
        · exact only q rest hq
      · rintro ⟨s, mem, hit, only⟩
        rcases List.mem_cons.mp mem with eq | rest
        · exact False.elim (hr (eq ▸ hit))
        · exact ⟨s, rest, hit, fun q hq => only q (List.mem_cons.mpr (Or.inr hq))⟩

structure Data (I R K V : Type) where
  routes : List R
  noDuplicates : distinct routes
  exhaustive : ∀ r, r ∈ routes
  visits : I → R → Bool
  fleet : Option Nat
  exits : K → R → Nat
  roundedBound : K → Nat
  routeCost : R → V
  sumCosts : List V → V

variable {I K V : Type} (d : Data I R K V) (θ : R → Bool)

def serves (i : I) (r : R) : Bool := θ r && d.visits i r

def common (v : V) : Prop :=
  (∀ u, d.fleet = some u → count θ d.routes = u) ∧
  (∀ k, d.roundedBound k ≤
    (d.routes.filter θ).foldr (fun r total => d.exits k r + total) 0) ∧
  v = d.sumCosts ((d.routes.filter θ).map d.routeCost)

def original (v : V) : Prop :=
  common d θ v ∧ ∀ i, count (serves d θ i) d.routes = 1

/-- Each customer names one route. Selected routes may only serve customers
assigned to them, and every assignment must be backed by a selected route. -/
def reformulated (v : V) : Prop :=
  common d θ v ∧ ∃ owner : I → R, ∀ i r,
    (θ r = true ∧ d.visits i r = true) ↔ r = owner i

theorem equivalent (v : V) : original d θ v ↔ reformulated d θ v := by
  constructor
  · rintro ⟨side, h⟩
    have unique := fun i => (oneCount _ _ d.noDuplicates).mp (h i)
    refine ⟨side, fun i => Classical.choose (unique i), ?_⟩
    intro i r
    obtain ⟨_, hit, only⟩ := Classical.choose_spec (unique i)
    rw [← Bool.and_eq_true]
    constructor
    · exact only r (d.exhaustive r)
    · intro eq
      rw [eq]
      exact hit
  · rintro ⟨side, owner, h⟩
    refine ⟨side, ?_⟩
    intro i
    apply (oneCount _ _ d.noDuplicates).mpr
    refine ⟨owner i, d.exhaustive _, ?_, ?_⟩
    · exact (Bool.and_eq_true _ _).mpr ((h i _).mpr rfl)
    · intro q _ hit
      exact (h i q).mp ((Bool.and_eq_true _ _).mp hit)

end ReformulationCheck

namespace Judgement
open ReformulationCheck OutcomeModels
set_option autoImplicit false

theorem certified {I R K V : Type} (d : Data I R K V) :
    ModelJudge.Equivalent (atInput .min (original d)) (atInput .min (reformulated d)) :=
  ofIff .min (equivalent d)

end Judgement
