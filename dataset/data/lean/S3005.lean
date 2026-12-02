import Init

namespace S3005

/- Eq. (14b). Two independently chosen line counts are replaced by two
zero-based four-valued enumeration indices. All other data and decisions
(including stop spacing and headways) flow unchanged into feasible and cost. -/
variable {Other R : Type}
def decode (i : Fin 4) := i.val + 1
def direct (rows : Nat → Nat → Other → Prop) (cost : Nat → Nat → Other → R)
    (cw ccw : Nat) (p : Other) (v : R) :=
  (1 ≤ cw ∧ cw ≤ 4) ∧ (1 ≤ ccw ∧ ccw ≤ 4) ∧ rows cw ccw p ∧ cost cw ccw p = v
def enumerated (rows : Nat → Nat → Other → Prop) (cost : Nat → Nat → Other → R)
    (cw ccw : Nat) (p : Other) (v : R) :=
  ∃ i j : Fin 4, decode i = cw ∧ decode j = ccw ∧
    rows (decode i) (decode j) p ∧ cost (decode i) (decode j) p = v

theorem equivalent (rows : Nat → Nat → Other → Prop) (cost : Nat → Nat → Other → R)
    (cw ccw : Nat) (p : Other) (v : R) :
    direct rows cost cw ccw p v ↔ enumerated rows cost cw ccw p v := by
  constructor
  · rintro ⟨⟨a,b⟩,⟨c,d⟩,feas,value⟩
    let i : Fin 4 := ⟨cw-1,by omega⟩
    let j : Fin 4 := ⟨ccw-1,by omega⟩
    have hi : decode i = cw := by dsimp [i,decode]; omega
    have hj : decode j = ccw := by dsimp [j,decode]; omega
    exact ⟨i,j,hi,hj,by simpa [hi,hj] using feas,by simpa [hi,hj] using value⟩
  · rintro ⟨i,j,rfl,rfl,h,c⟩
    have hi := i.isLt
    have hj := j.isLt
    exact ⟨⟨by dsimp [decode]; omega,by dsimp [decode]; omega⟩,
      ⟨by dsimp [decode]; omega,by dsimp [decode]; omega⟩,h,c⟩

#print axioms equivalent
end S3005

