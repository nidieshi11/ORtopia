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

inductive Mode where
  | suspended | working
  deriving DecidableEq

def fee [OfNat S 0] (cost : S) : Mode → Mode → S
  | .suspended, .working => cost
  | _, _ => 0

structure Data (H S V : Type) where
  before : H → Mode
  after : H → Mode
  flowPay : H → S
  impulsePay : H → S
  prePromise : H → S
  arrivalJump : H → S
  switchJump : H → S
  promise : H → S
  cap : S
  effortCost : S
  beta : S
  startCost : S
  switchingProcessAndIntegrability : Prop
  promiseKeeping : Prop
  /-- Expected discounted operating receipts less wages, net operating costs
  and the supplied stream of switching fees, including time zero. -/
  payoff : (H → S) → V

variable {H S V : Type}

def common [LE S] [OfNat S 0] [Neg S] (d : Data H S V) : Prop :=
  d.switchingProcessAndIntegrability ∧ d.promiseKeeping ∧ ∀ h,
    0 ≤ d.impulsePay h ∧ 0 ≤ d.flowPay h ∧ 0 ≤ d.promise h ∧ d.promise h ≤ d.cap ∧
    -d.prePromise h ≤ d.arrivalJump h ∧ d.switchJump h ≤ d.prePromise h

def sourceOutcomes [LE S] [OfNat S 0] [Neg S] (d : Data H S V) (z : V) : Prop :=
  (common d ∧
      (∀ h, (if d.after h = .working then d.effortCost else 0) ≤ d.flowPay h) ∧
      (∀ h, d.after h = .working → d.beta ≤ d.arrivalJump h) ∧
      d.payoff (fun h => fee d.startCost (d.before h) (d.after h)) = z)

def rebuiltOutcomes [LE S] [OfNat S 0] [Neg S] (d : Data H S V) (z : V) : Prop :=
  (common d ∧
      (∀ h, d.after h = .working → d.effortCost ≤ d.flowPay h ∧ d.beta ≤ d.arrivalJump h) ∧
      d.payoff (fun h => if d.before h = .suspended ∧ d.after h = .working
                         then d.startCost else 0) = z)

/-- The transition lookup equals a charge on starts and restarts only;
LL and local working-mode IC become implications for explicit modes.
The same discounting operator receives pointwise identical fees. -/
theorem equivalent [LE S] [OfNat S 0] [Neg S] (d : Data H S V) (z : V) :
    sourceOutcomes d z ↔ rebuiltOutcomes d z := by
  unfold sourceOutcomes rebuiltOutcomes
  have amounts : (fun h => fee d.startCost (d.before h) (d.after h)) =
      (fun h => if d.before h = .suspended ∧ d.after h = .working then d.startCost else 0) := by
    funext h
    cases d.before h <;> cases d.after h <;> rfl
  rw [amounts]
  constructor
  · intro ⟨hc, hl, hi, hz⟩
    refine ⟨hc, ?_, hz⟩
    intro h ha
    exact ⟨by simpa [ha] using hl h, hi h ha⟩
  · intro ⟨hc, hw, hz⟩
    refine ⟨hc, ?_, fun h ha => (hw h ha).2, hz⟩
    intro h
    by_cases ha : d.after h = .working
    · simpa [ha] using (hw h ha).1
    · simpa [ha] using (hc.2.2 h).2.1

end ReformulationCheck
end

-- Source module: Judgement.lean
section
namespace Judgement
open ReformulationCheck

variable {H S V : Type}

/-- Cumulative payments L, planned switch count D and random-switch intensity q
are the three public contract controls. Mode and promise paths are derived
from that same triple by the supplied interpretation. -/
structure SwitchingContract (H S : Type) where
  payments : H → S
  plannedSwitches : H → Nat
  switchIntensity : H → S

structure Environment (H S V : Type) where
  paths : SwitchingContract H S → Data H S V
  cap : S
  effortCost : S
  beta : S
  startCost : S

def Environment.forPlan (e : Environment H S V) (p : SwitchingContract H S) : Data H S V :=
  { e.paths p with cap := e.cap, effortCost := e.effortCost, beta := e.beta, startCost := e.startCost }

def source [LE S] [OfNat S 0] [Neg S] (environment : Environment H S V) : ModelJudge.Model Unit (SwitchingContract H S) V :=
  OutcomeModels.atInput .max (fun p z => sourceOutcomes (environment.forPlan p) z)

def rebuilt [LE S] [OfNat S 0] [Neg S] (environment : Environment H S V) : ModelJudge.Model Unit (SwitchingContract H S) V :=
  OutcomeModels.atInput .max (fun p z => rebuiltOutcomes (environment.forPlan p) z)

theorem certified [LE S] [OfNat S 0] [Neg S]
    (environment : Environment H S V) :
    ModelJudge.Equivalent (source environment) (rebuilt environment) :=
  OutcomeModels.ofIff .max (fun p z => equivalent (environment.forPlan p) z)

end Judgement
end

#print axioms ReformulationCheck.equivalent
#print axioms Judgement.certified
