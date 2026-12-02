import Lean

namespace ORtopia.S4008
/- Discounted risk-sensitive POMDP. Source L1–14 and the accumulated-cost and
   augmented-state updates below Eq. (3.5). This is a hidden-path calculation:
   a policy sees only its own observation history, never the realized sum. -/
def discounted {R : Type} [OfNat R 0] [Add R] [Mul R] (β : R) : List R → R
  | [] => 0
  | c :: rest => c + β * discounted β rest

def accumulate {R : Type} [Add R] [Mul R] (β : R) (s z : R) : List R → R
  | [] => s
  | c :: rest => accumulate β (s + z*c) (z*β) rest

theorem accumulation_identity {R : Type} [OfNat R 0] [Add R] [Mul R]
    (az : ∀ a : R, a + 0 = a) (mz : ∀ a : R, a * 0 = 0)
    (aa : ∀ a b c : R, (a+b)+c = a+(b+c))
    (ma : ∀ a b c : R, (a*b)*c = a*(b*c))
    (dist : ∀ a b c : R, a*(b+c) = a*b+a*c)
    (β s z : R) (path : List R) :
    accumulate β s z path = s + z * discounted β path := by
  induction path generalizing s z with
  | nil => simp only [accumulate, discounted, mz, az]
  | cons c rest ih =>
    rw [accumulate, ih, discounted, dist, aa, ma]

theorem utility_graph {R V : Type} [OfNat R 0] [Add R] [Mul R]
    (az : ∀ a : R, a + 0 = a) (mz : ∀ a : R, a * 0 = 0)
    (aa : ∀ a b c : R, (a+b)+c = a+(b+c))
    (ma : ∀ a b c : R, (a*b)*c = a*(b*c))
    (dist : ∀ a b c : R, a*(b+c) = a*b+a*c)
    (β s z : R) (path : List R) (U : R → V) (v : V) :
    U (accumulate β s z path) = v ↔ U (s + z * discounted β path) = v := by
  rw [accumulation_identity az mz aa ma dist]

#print axioms utility_graph
end ORtopia.S4008
