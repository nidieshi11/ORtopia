import Init

namespace S3007

/- Eq. (2), t>0, and the on-hand content entering cost (3). Up is
zero-extended to negative times; the time-zero action is kept. At u>lead
the profile is frozen at lead. The native order/plus/minus here can be
interpreted on real time and real-valued inventory. -/
variable {T Ω R : Type} [LE T] [LT T] [DecidableRel ((· ≤ ·) : T → T → Prop)] [Add T] [Sub T]
  [OfNat T 0] [OfNat R 0] [Add R] [Sub R]

def activeOffset (lead u : T) := if u ≤ lead then u else lead

def released (up : Ω → T → R) (w : Ω) (r : T) : R :=
  if (0 : T) ≤ r then up w r else 0

abbrev AfterOpening (T : Type) [LT T] [OfNat T 0] := {t : T // 0 < t}
abbrev Offset (T : Type) [LE T] [OfNat T 0] := {u : T // 0 ≤ u}

def profile (x0 : T → R) (up down noise : Ω → T → R) (lead : T) (w : Ω) (date : AfterOpening T) (u : Offset T) :=
  let k := activeOffset lead u.val
  let t := date.val
  x0 (k+t) + released up w (t+k-lead) - down w t + noise w t

theorem equivalent (x0 : T → R) (up down noise : Ω → T → R) (lead : T) (h0 : (0 : T) ≤ lead)
  (zeroLeZero : (0 : T) ≤ 0)
  (leftZero : ∀ t : T, 0+t=t) (rightZero : ∀ t : T, t+0=t)
  (admissible : (Ω → T → R) → (Ω → T → R) → Prop)
  (cost : (Ω → AfterOpening T → R) → (Ω → T → R) → (Ω → T → R) → R) (v : R) :
  (∃ path : Ω → AfterOpening T → Offset T → R, (∀ w t u, path w t u = profile x0 up down noise lead w t u) ∧
    admissible up down ∧ cost (fun w t => path w t ⟨0, zeroLeZero⟩) up down = v) ↔
  (admissible up down ∧ cost (fun w (t : AfterOpening T) => x0 t.val +
    released up w (t.val-lead) - down w t.val + noise w t.val) up down = v) := by
  have zeroAt (w : Ω) (t : AfterOpening T) : profile x0 up down noise lead w t ⟨0, zeroLeZero⟩ =
      x0 t.val + released up w (t.val-lead) - down w t.val + noise w t.val := by
    simp [profile,activeOffset,h0,leftZero,rightZero]
  constructor
  · rintro ⟨path,hp,ha,hv⟩
    exact ⟨ha,by simpa only [hp,zeroAt] using hv⟩
  · rintro ⟨ha,hv⟩
    exact ⟨_,fun _ _ _ => rfl,ha,by simpa only [zeroAt] using hv⟩

#print axioms equivalent
end S3007

