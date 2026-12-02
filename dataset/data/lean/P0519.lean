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

abbrev Path (W K : Type) := W → Nat → K
structure Market (K W : Type) where
  lead : Nat
  demand : Path W K
  hold : K
  penalty : K
  count : Nat → K
  expectation : (W → K) → K
  /-- Conditional expectation of the supplied random variable given the state. -/
  conditional : (W → K × List K) → (W → K) → W → K
  limsup : (Nat → K) → K
  almostSure : (W → Prop) → Prop

variable {K W : Type} [OfNat K 0] [Add K] [Sub K] [Mul K] [Div K] [Max K] [LE K]
variable (m : Market K W)
def ending (stock : Path W K) (ω : W) (t : Nat) :=
  max (stock ω t - m.demand ω t) 0
def lost (stock : Path W K) (ω : W) (t : Nat) :=
  max (m.demand ω t - stock ω t) 0
def review (stock order : Path W K) (t : Nat) (ω : W) :=
  (stock ω t, (List.range (m.lead-1)).map (fun j => order ω (t+1+j)))

def policy (u : K) (stock order j : Path W K) : Prop :=
  0 < m.lead ∧ 0 ≤ u ∧ m.almostSure (fun ω =>
    stock ω 0 = 0 ∧ (∀ t, t < m.lead → order ω t = 0) ∧
    ∀ t, 0 ≤ stock ω t ∧ 0 ≤ order ω t ∧
      stock ω (t+1) = j ω t + order ω (t+1) ∧
      order ω (t+m.lead) = max (u - m.conditional (review m stock order t)
        (fun w => j w (t+m.lead-1)) ω) 0)

def averageCost (j l : Path W K) : K :=
  m.limsup fun n => m.expectation (fun ω =>
    (List.range (n+1)).foldl (fun acc k =>
      acc + (m.hold * j ω (m.lead+k) + m.penalty * l ω (m.lead+k))) 0 / m.count (n+1))

/-- Substitute the realized lost sales and ending inventory before taking any
    expectation or limsup. Preserve the same target and the same ordered
    pipeline at every review. No finite-horizon truncation or optimum required. -/
theorem equivalent (stock order : Path W K) (u value : K) :
    (∃ (j l : Path W K),
      (∀ ω t, j ω t = max (stock ω t - m.demand ω t) 0) ∧
      (∀ ω t, l ω t = max (m.demand ω t - stock ω t) 0) ∧
      policy m u stock order j ∧ averageCost m j l = value) ↔
    (policy m u stock order (ending m stock) ∧
      averageCost m (ending m stock) (lost m stock) = value) := by
  constructor
  · rintro ⟨j, l, hj, hl, hp, hv⟩
    have ej : j = ending m stock := funext (fun ω => funext (hj ω))
    have el : l = lost m stock := funext (fun ω => funext (hl ω))
    exact ⟨by simpa [ej] using hp, by simpa [ej, el] using hv⟩
  · rintro ⟨hp, hv⟩
    exact ⟨ending m stock, lost m stock, fun _ _ => rfl, fun _ _ => rfl, hp, hv⟩

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {K W : Type} [OfNat K 0] [Add K] [Sub K] [Mul K] [Div K] [Max K] [LE K]
variable (m : Market K W)

/-- Project the reference constraints onto the business plan and its exact score. -/
def source (stock order : Path W K) (u value : K) : Prop :=
  ∃ (j l : Path W K),
    (∀ ω t, j ω t = max (stock ω t - m.demand ω t) 0) ∧
    (∀ ω t, l ω t = max (m.demand ω t - stock ω t) 0) ∧
    policy m u stock order j ∧ averageCost m j l = value

/-- Project the alternative representation onto the same plan and score. -/
def rebuilt (stock order : Path W K) (u value : K) : Prop :=
  policy m u stock order (ending m stock) ∧
    averageCost m (ending m stock) (lost m stock) = value

theorem certified :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (fun (p : Path W K × Path W K × K) v => source m p.1 p.2.1 p.2.2 v))
      (OutcomeModels.atInput .min (fun (p : Path W K × Path W K × K) v => rebuilt m p.1 p.2.1 p.2.2 v)) :=
  OutcomeModels.ofIff .min (fun p v => ReformulationCheck.equivalent m p.1 p.2.1 p.2.2 v)

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
