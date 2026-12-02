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

/-- Each row of a menu records one actual wage/effort contract, inclusive of
its enforceability conditions under the Brownian output law. -/
structure Data (C S : Type) where
  goodContract : C → Prop
  badContract : C → Prop
  goodFrom : C → S
  badFrom : C → S
  trueGoodProfit : C → S
  trueBadProfit : C → S
  reserve : S
  pg : S
  pb : S

variable {C S : Type}

def eligibleOnly [LE S] (d : Data C S) (g : C) : Prop :=
  d.goodContract g ∧ d.reserve ≤ d.goodFrom g ∧ d.badFrom g ≤ d.reserve

def eligibleBoth [LE S] (d : Data C S) (g b : C) : Prop :=
  d.goodContract g ∧ d.badContract b ∧ d.reserve ≤ d.badFrom b ∧
  d.badFrom g ≤ d.badFrom b ∧ d.goodFrom b ≤ d.goodFrom g

/-- A menu names the good-type offer and makes the bad-type offer optional.
The good-only payoff is conditional on hiring the good type; the two-contract
payoff is the prior-weighted sum. -/
def menuRows [LE S] (d : Data C S) (g : C) (b : Option C) : Prop :=
  d.goodContract g ∧
    match b with
    | none => d.badFrom g ≤ d.reserve ∧ d.reserve ≤ d.goodFrom g
    | some c => d.badContract c ∧ d.goodFrom c ≤ d.goodFrom g ∧
        d.badFrom g ≤ d.badFrom c ∧ d.reserve ≤ d.badFrom c

def menuProfit [Add S] [Mul S] (d : Data C S) (g : C) (b : Option C) : S :=
  match b with
  | none => d.trueGoodProfit g
  | some c => d.pg * d.trueGoodProfit g + d.pb * d.trueBadProfit c

def sourceOutcomes [LE S] [Add S] [Mul S] (d : Data C S)
    (g : C) (offer : Option C) (z : S) : Prop :=
  (menuRows d g offer ∧ menuProfit d g offer = z)

def rebuiltOutcomes [LE S] [Add S] [Mul S] (d : Data C S)
    (g : C) (offer : Option C) (z : S) : Prop :=
  ((offer = none ∧ eligibleOnly d g ∧ d.trueGoodProfit g = z) ∨
     ∃ b, offer = some b ∧ eligibleBoth d g b ∧
       d.pg * d.trueGoodProfit g + d.pb * d.trueBadProfit b = z)

/-- For every offered good contract, optional bad contract and reported
profit, the unified menu model and the two separate regime models have the
same attainable outcomes, including the weak participation boundaries. -/
theorem equivalent [LE S] [Add S] [Mul S] (d : Data C S)
    (g : C) (offer : Option C) (z : S) :
    sourceOutcomes d g offer z ↔ rebuiltOutcomes d g offer z := by
  unfold sourceOutcomes rebuiltOutcomes
  cases offer with
  | none =>
    simp [menuRows, menuProfit, eligibleOnly, and_assoc, and_comm, and_left_comm]
  | some b =>
    simp [menuRows, menuProfit, eligibleBoth, and_assoc, and_comm, and_left_comm]

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {C S : Type}

def source [LE S] [Add S] [Mul S] (d : Data C S) : ModelJudge.Model Unit (C × Option C) S :=
  OutcomeModels.atInput .max (fun p z => sourceOutcomes d p.1 p.2 z)

def rebuilt [LE S] [Add S] [Mul S] (d : Data C S) : ModelJudge.Model Unit (C × Option C) S :=
  OutcomeModels.atInput .max (fun p z => rebuiltOutcomes d p.1 p.2 z)

theorem certified [LE S] [Add S] [Mul S]
    (d : Data C S) :
    ModelJudge.Equivalent (source d) (rebuilt d) :=
  OutcomeModels.ofIff .max (fun p z => equivalent d p.1 p.2 z)

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
