import Lean

namespace ORtopia.S4001
/- Single-period newsvendor, population cost, mathematical_model.tex lines 4–13.
   Ω is the demand-outcome space. E is the SAME population expectation on both sides.
   q is fixed before an outcome is known. Sales, unmet demand and leftovers are
   not extra decisions. Introducing two whole outcome-indexed accounting vectors
   must neither free a scenario cost nor alter the order quantity. -/
theorem loss_graph {Ω R : Type} [LE R] [OfNat R 0] [Sub R] [Max R] [Mul R] [Add R]
    (d : Ω → R) (E : (Ω → R) → R) (q b h v : R) :
    (0 ≤ q ∧ E (fun w => b * max 0 (d w - q) + h * max 0 (q - d w)) = v) ↔
    (∃ short left : Ω → R,
        0 ≤ q ∧ (∀ w, short w = max 0 (d w - q)) ∧
        (∀ w, left w = max 0 (q - d w)) ∧
        E (fun w => b * short w + h * left w) = v) := by
  constructor
  · rintro ⟨hq, hv⟩
    exact ⟨_, _, hq, fun _ => rfl, fun _ => rfl, hv⟩
  · rintro ⟨short, left, hq, hs, hl, hv⟩
    have hshort : short = fun w => max 0 (d w - q) := funext hs
    have hleft : left = fun w => max 0 (q - d w) := funext hl
    simpa only [hshort, hleft] using And.intro hq hv

#print axioms loss_graph
end ORtopia.S4001
