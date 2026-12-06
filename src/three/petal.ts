import type { SurfaceFn } from './core'
import { clamp, smoothstep, vnoise } from './core'

/**
 * A petal / tepal / leaf is a parametric surface S(u, v):
 *   u in [0,1] runs along a curved central axis (base -> tip)
 *   v in [-1,1] runs across the width
 * The axis is integrated from a pitch curve, the width follows a tapered
 * profile, and the cross-section is folded, cupped, rolled, twisted and ruffled.
 */
export interface PetalSpec {
  L: number
  W: number
  peakU: number
  tipSharp: number
  baseW: number
  pitch0: number
  bend: number
  bend3: number
  twist: number
  fold: number
  foldW: number
  cup: number
  roll: number
  rib: number
  ribFreq: number
  ruffle: number
  ruffleFreq: number
  ruffleStart: number
  wave: number
  sag: number
  noise: number
  seed: number
}

export function petalDefaults(p: Partial<PetalSpec> = {}): PetalSpec {
  return {
    L: 1, W: 0.2, peakU: 0.45, tipSharp: 0.8, baseW: 0.06,
    pitch0: 0.5, bend: -1.2, bend3: 0,
    twist: 0.2, fold: 0.05, foldW: 0.22, cup: 0.12, roll: 0.15, rib: 0, ribFreq: 3,
    ruffle: 0.01, ruffleFreq: 6, ruffleStart: 0.55, wave: 0.03, sag: 0, noise: 0.002, seed: 1,
    ...p,
  }
}

export function petalSurface(s: PetalSpec): SurfaceFn {
  const N = 240
  const ax = new Float64Array(N + 1)
  const ay = new Float64Array(N + 1)
  const pit = new Float64Array(N + 1)
  const du = 1 / N
  for (let i = 0; i <= N; i++) {
    const u = i * du
    pit[i] = s.pitch0 + s.bend * u + s.bend3 * u * u * u
  }
  for (let i = 1; i <= N; i++) {
    const pm = (pit[i] + pit[i - 1]) / 2
    ax[i] = ax[i - 1] + Math.cos(pm) * s.L * du
    ay[i] = ay[i - 1] + Math.sin(pm) * s.L * du
  }
  const k = Math.log(0.5) / Math.log(clamp(s.peakU, 0.1, 0.9))
  const ph1 = s.seed * 2.399, ph2 = s.seed * 4.113
  const TWO_PI = Math.PI * 2

  return (u, v, o) => {
    const uu = clamp(u, 0, 1)
    const fi = uu * N
    const i = Math.min(N - 1, Math.floor(fi))
    const f = fi - i
    const X = ax[i] + (ax[i + 1] - ax[i]) * f
    const Y = ay[i] + (ay[i + 1] - ay[i]) * f
    const pitch = pit[i] + (pit[i + 1] - pit[i]) * f

    const prof = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(uu, k))), s.tipSharp)
    let w = s.W * Math.max(prof, s.baseW * (1 - uu))
    const av = Math.abs(v)
    const edge = smoothstep(0.5, 1, av)
    w *= 1 + s.wave * edge * Math.sin(uu * TWO_PI * (s.ruffleFreq * 0.7) + ph1)

    const lat = v * w
    let h = s.cup * w * v * v
    h -= s.fold * Math.exp(-(v * v) / (s.foldW * s.foldW)) * smoothstep(0, 0.2, uu) * (1 - 0.5 * uu)
    h += s.roll * w * edge * edge
    if (s.rib) h += s.rib * w * Math.cos(v * Math.PI * s.ribFreq)
    if (s.ruffle) {
      const e = smoothstep(s.ruffleStart, 1, av) * (0.25 + 0.75 * uu)
      h += s.ruffle * e * (0.6 * Math.sin(uu * TWO_PI * s.ruffleFreq + ph1 + v * 1.7) + 0.4 * Math.sin(uu * TWO_PI * s.ruffleFreq * 1.73 + ph2 + av * 3.1))
    }
    h += s.sag * uu * uu
    if (s.noise) h += s.noise * (vnoise(uu * 11, v * 6, s.seed) - 0.5) * 2

    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    // T = (cp, sp, 0); N0 = (-sp, cp, 0); Z = (0,0,1)
    const tw = s.twist * uu
    const ct = Math.cos(tw), st = Math.sin(tw)
    // lateral = ct*Z + st*N0 ; up = ct*N0 - st*Z
    const lx = st * -sp, ly = st * cp, lz = ct
    const ux = ct * -sp, uy = ct * cp, uz = -st
    o[0] = X + lx * lat + ux * h
    o[1] = Y + ly * lat + uy * h
    o[2] = lz * lat + uz * h
  }
}
