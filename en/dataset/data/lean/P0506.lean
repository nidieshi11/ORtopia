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

/- Full and reduced workload controls live on the SAME filtered Brownian
space. The comparison is conditional on two admissible cone decompositions.
With the same workload path almost surely, discounted holding cost agrees. -/
structure Workload (Ω T W V : Type) where
  brownianInput : Ω → T → W
  addDisplacement : W → W → W
  inWorkloadCone : W → Prop
  ae : (Ω → Prop) → Prop
  aeTrue : ∀ p, (∀ o, p o) → ae p
  aeMono : ∀ p q, ae p → (∀ o, p o → q o) → ae q
  aeAnd : ∀ p q, ae p → ae q → ae (fun o => p o ∧ q o)
  cost : (Ω → T → W) → V
  adaptedWorkload : (Ω → T → W) → Prop
  cadlagWorkload : (Ω → T → W) → Prop
  costCongr : ∀ x y, ae (fun o => ∀ t, x o t = y o t) → cost x = cost y

structure Controls (Ω T W U : Type) where
  displacement : U → Ω → T → W
  adapted : U → Prop
  cadlag : U → Prop
  initialAndMonotone : U → Ω → Prop

variable {Ω T W V U Z : Type}

def workloadPath (d : Workload Ω T W V) (m : Controls Ω T W U) (u : U) (o t) :=
  d.addDisplacement (d.brownianInput o t) (m.displacement u o t)

def feasible (d : Workload Ω T W V) (m : Controls Ω T W U) (u : U) : Prop :=
  m.adapted u ∧ m.cadlag u ∧ d.ae (fun o => m.initialAndMonotone u o) ∧
  d.ae (fun o => ∀ t, d.inWorkloadCone (workloadPath d m u o t))

/-- A direction of the cone representation: apply nonnegative column
coefficients to a control, preserving its path properties and displacement.
No optimality or equality of feasible-value sets is assumed here. -/
structure ColumnMap (d : Workload Ω T W V) (m : Controls Ω T W U) (n : Controls Ω T W Z) where
  transform : U → Z
  preservesAdapted : ∀ u, m.adapted u → n.adapted (transform u)
  preservesCadlag : ∀ u, m.cadlag u → n.cadlag (transform u)
  preservesMonotone : ∀ u o, m.initialAndMonotone u o → n.initialAndMonotone (transform u) o
  columns : ∀ u o t, m.displacement u o t = n.displacement (transform u) o t

theorem transport (d : Workload Ω T W V) (m : Controls Ω T W U) (n : Controls Ω T W Z)
    (f : ColumnMap d m n) (u : U) (hu : feasible d m u) :
    feasible d n (f.transform u) ∧
    d.cost (workloadPath d m u) = d.cost (workloadPath d n (f.transform u)) := by
  have eqPath : ∀ o t, workloadPath d m u o t = workloadPath d n (f.transform u) o t :=
    fun o t => congrArg (d.addDisplacement (d.brownianInput o t)) (f.columns u o t)
  obtain ⟨ha,hc,hm,hw⟩ := hu
  refine ⟨⟨f.preservesAdapted u ha, f.preservesCadlag u hc,
    d.aeMono _ _ hm (f.preservesMonotone u), d.aeMono _ _ hw ?_⟩,
    d.costCongr _ _ (d.aeTrue _ eqPath)⟩
  intro o hp t
  rw [← eqPath o t]
  exact hp t

theorem coneEquivalent (d : Workload Ω T W V) (full : Controls Ω T W U) (reduced : Controls Ω T W Z)
    (forward : ColumnMap d full reduced) (backward : ColumnMap d reduced full) (v : V) :
    (∃ u, feasible d full u ∧ d.cost (workloadPath d full u) = v) ↔
    (∃ z, feasible d reduced z ∧ d.cost (workloadPath d reduced z) = v) := by
  constructor
  · rintro ⟨u, hu, hv⟩
    obtain ⟨hz, he⟩ := transport d full reduced forward u hu
    exact ⟨forward.transform u, hz, he.symm.trans hv⟩
  · rintro ⟨z, hz, hv⟩
    obtain ⟨hu, he⟩ := transport d reduced full backward z hz
    exact ⟨backward.transform z, hu, he.symm.trans hv⟩

/-- Eliminate the explicit workload process W in the reduced model (4.7).
The balance is required simultaneously at every time almost surely.
The same value statement holds on each filtered input space. -/
theorem equivalent (d : Workload Ω T W V) (m : Controls Ω T W U) (u : U) (v : V)
    (adaptedSum : m.adapted u → d.adaptedWorkload (workloadPath d m u))
    (cadlagSum : m.cadlag u → d.cadlagWorkload (workloadPath d m u)) :
    (∃ w : Ω → T → W, d.adaptedWorkload w ∧ d.cadlagWorkload w ∧
       m.adapted u ∧ m.cadlag u ∧
       d.ae (fun o => m.initialAndMonotone u o) ∧
       d.ae (fun o => ∀ t, w o t = workloadPath d m u o t) ∧
       d.ae (fun o => ∀ t, d.inWorkloadCone (w o t)) ∧ d.cost w = v) ↔
    (feasible d m u ∧ d.cost (workloadPath d m u) = v) := by
  constructor
  · rintro ⟨w, _, _, ha, hc, hm, balance, hw, hv⟩
    refine ⟨⟨ha, hc, hm, d.aeMono _ _ (d.aeAnd _ _ balance hw) ?_⟩,
      (d.costCongr _ _ balance).symm.trans hv⟩
    intro o hs t
    rw [← hs.1 t]
    exact hs.2 t
  · rintro ⟨⟨ha, hc, hm, hw⟩, hv⟩
    exact ⟨workloadPath d m u, adaptedSum ha, cadlagSum hc, ha, hc, hm,
      d.aeTrue _ (fun _ _ => rfl), hw, hv⟩

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {Ω T W V U : Type}

def source (d : Workload Ω T W V) (m : Controls Ω T W U) (p : U) (v : V) : Prop :=
  ∃ w : Ω → T → W, d.adaptedWorkload w ∧ d.cadlagWorkload w ∧
    m.adapted p ∧ m.cadlag p ∧ d.ae (fun o => m.initialAndMonotone p o) ∧
    d.ae (fun o => ∀ t, w o t = workloadPath d m p o t) ∧
    d.ae (fun o => ∀ t, d.inWorkloadCone (w o t)) ∧ d.cost w = v

def reconstructed (d : Workload Ω T W V) (m : Controls Ω T W U) (p : U) (v : V) : Prop :=
  feasible d m p ∧ d.cost (workloadPath d m p) = v

/-- Observe the same reduced control on one fixed filtered Brownian space, retaining the regularity of its canonical workload and its expected discounted cost. -/
theorem certified (d : Workload Ω T W V) (m : Controls Ω T W U)
    (adaptedSum : ∀ u, m.adapted u → d.adaptedWorkload (workloadPath d m u))
    (cadlagSum : ∀ u, m.cadlag u → d.cadlagWorkload (workloadPath d m u)) :
    ModelJudge.Equivalent (OutcomeModels.atInput .min (source d m))
      (OutcomeModels.atInput .min (reconstructed d m)) :=
  OutcomeModels.ofIff .min (fun p v => equivalent d m p v (adaptedSum p) (cadlagSum p))

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
