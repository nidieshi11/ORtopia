import Lean

namespace ORtopia.S4006
/- Finite-horizon DEC-POMDP, L25–63. The two history types can be instantiated
   with the finite observation lists of each agent. Their empty histories are
   available even at horizon zero. The admissible joint controller is represented
   by both outputs on pairs of histories. Its first output must ignore agent 2's
   history and vice versa. This is a policy representation, not shared observation. -/
def privateOutputs {H K A B : Type} (joint : H → K → A × B) : Prop :=
  (∀ h k k', (joint h k).1 = (joint h k').1) ∧
  (∀ k h h', (joint h k).2 = (joint h' k).2)

theorem decentralized_policy_graph {H K A B V : Type} (h0 : H) (k0 : K)
    (joint : H → K → A × B) (expectedReward : (H → K → A × B) → V) (v : V) :
    (privateOutputs joint ∧ expectedReward joint = v) ↔
    (∃ (a : H → A) (b : K → B), (∀ h k, joint h k = (a h, b k)) ∧
      expectedReward (fun h k => (a h, b k)) = v) := by
  constructor
  · rintro ⟨⟨left, right⟩, hv⟩
    let a := fun h => (joint h k0).1
    let b := fun k => (joint h0 k).2
    have hpair : ∀ h k, joint h k = (a h, b k) := fun h k =>
      Prod.ext (left h k k0) (right k h h0)
    refine ⟨a, b, hpair, ?_⟩
    have he : joint = fun h k => (a h, b k) := funext fun h => funext (hpair h)
    rw [← he]
    exact hv
  · rintro ⟨a, b, hpair, hv⟩
    have he : joint = fun h k => (a h, b k) := funext fun h => funext (hpair h)
    rw [he]
    exact ⟨⟨fun _ _ _ => rfl, fun _ _ _ => rfl⟩, hv⟩

#print axioms decentralized_policy_graph
end ORtopia.S4006
