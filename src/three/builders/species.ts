import { Matrix4, Vector3 } from 'three'
import type { ColorFn, RGB } from '../core'
import {
  LineBuffer, PointBuffer, clamp, frac, emitSurface, emitTube, hex, lerp, mix, mulberry32, smoothstep, vnoise,
} from '../core'
import { petalDefaults, petalSurface } from '../petal'
import type { FlowerGeom, VariantInfo } from '../types'
import { cupSurface, roseSurface } from './cup'
import { buildLeaf } from './foliage'

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const jit = (out: RGB, r: () => number, a = 0.1) => {
  const j = 1 - a / 2 + a * r()
  out[0] = clamp(out[0] * j); out[1] = clamp(out[1] * j); out[2] = clamp(out[2] * (0.97 + 0.06 * r()))
}
const rotY = (a: number) => new Matrix4().makeRotationY(a)

/* ============================== ROSE ============================== */

export const ROSE_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Deep red', swatch: '#8f1128' },
  { id: 1, name: 'Blush', swatch: '#f0b9bf' },
  { id: 2, name: 'Soft cream', swatch: '#f4e6cf' },
  { id: 3, name: 'Apricot', swatch: '#f0a37a' },
]
const ROSE_PAL: { deep: RGB; mid: RGB; rim: RGB }[] = [
  { deep: hex('#4a0614'), mid: hex('#9a1230'), rim: hex('#cf3a52') },
  { deep: hex('#c77f8a'), mid: hex('#efb5bb'), rim: hex('#fbe3e4') },
  { deep: hex('#d6b890'), mid: hex('#f1dfc2'), rim: hex('#fdf6ea') },
  { deep: hex('#c8643f'), mid: hex('#f0a37a'), rim: hex('#fbd9bd') },
]

export function buildRose(variant = 0, quality = 1, seed = 21): FlowerGeom {
  const rnd = mulberry32(seed * 3571 + variant)
  const pal = ROSE_PAL[variant % ROSE_PAL.length]
  const buf = new PointBuffer(110000)
  const N = 30
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1) // 0 inner .. 1 outer
    const inner = smoothstep(0.0, 0.3, 1 - t)
    const spec = {
      az: k * GOLDEN,
      R: 0.08 + 0.14 * Math.min(1, t * 3) + 0.3 * Math.pow(Math.max(0, t - 0.1) / 0.9, 0.9) + 0.025 * rnd(),
      H: 0.82 - 0.3 * t + 0.05 * rnd(),
      span: lerp(1.95, 1.05, Math.pow(t, 0.7)),
      close: lerp(0.78, 0.12, Math.pow(t, 0.7)),
      flare: 0.16 * Math.pow(t, 2.4),
      ruffle: 0.006 + 0.02 * t,
      ruffleFreq: 5 + 3 * rnd(),
      swirl: 0.5 * inner,
      seed: seed + k,
    }
    const fn = roseSurface(spec)
    const color: ColorFn = (c, out) => {
      const n = vnoise(c.u * 6, c.v * 3, k)
      mix(pal.deep, pal.mid, smoothstep(0, 0.65, c.u) * (0.5 + 0.5 * t) + 0.18 * n, out)
      mix(out, pal.rim, smoothstep(0.62, 1, c.u) * 0.75 + smoothstep(0.75, 1, Math.abs(c.v)) * 0.2, out)
      if (c.side < 0) mix(out, pal.deep, 0.4, out)
      const ao = 0.5 + 0.5 * smoothstep(0.04, 0.55, c.u)
      out[0] *= ao; out[1] *= ao; out[2] *= ao
      const pt = 0.92 + 0.16 * frac(Math.sin(k * 12.9898) * 43758.5)
      out[0] *= pt; out[1] *= pt; out[2] *= pt
      jit(out, c.r, 0.14)
    }
    emitSurface(buf, {
      fn, color, count: Math.round((1500 + 5200 * Math.pow(t, 0.9)) * quality), rnd, size: 1.1, thick: 0.005,
      flex: (u) => 0.1 + 0.6 * u * t, open: (u) => u * (0.15 + 0.85 * t), frontFrac: 0.62,
      orderBase: 0.1 + 0.4 * t, orderScale: 0.5,
    })
  }
  const g1 = hex('#4a6a34'), g2 = hex('#7f9c4e')
  for (let i = 0; i < Math.round(1400 * quality); i++) {
    const a = rnd() * 6.28, y = -0.08 * rnd(), r = 0.06 + 0.05 * (1 + y * 8) + 0.02 * rnd()
    const c = mix(g1, g2, rnd())
    buf.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), -0.2, Math.sin(a), c[0], c[1], c[2], rnd(), 1, 0.2, 0.1, 0, 0)
  }
  return { name: 'Garden rose', points: buf.finish(seed), radius: 0.6, height: 0.8 }
}

/* ============================== PEONY ============================== */

export const PEONY_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Blush', swatch: '#f3c3cf' },
  { id: 1, name: 'Pale cream', swatch: '#f5ead7' },
  { id: 2, name: 'Rich pink', swatch: '#d9487c' },
  { id: 3, name: 'Coral', swatch: '#f08f77' },
]
const PEONY_PAL: { deep: RGB; mid: RGB; rim: RGB }[] = [
  { deep: hex('#d98aa0'), mid: hex('#f4c6d1'), rim: hex('#fff0f3') },
  { deep: hex('#e0c9a0'), mid: hex('#f6ebd8'), rim: hex('#fffaf0') },
  { deep: hex('#a41c55'), mid: hex('#dc5688'), rim: hex('#f6a9c4') },
  { deep: hex('#d0583f'), mid: hex('#f39a82'), rim: hex('#fcd1c0') },
]

export function buildPeony(variant = 0, quality = 1, seed = 22): FlowerGeom {
  const rnd = mulberry32(seed * 2713 + variant)
  const pal = PEONY_PAL[variant % PEONY_PAL.length]
  const buf = new PointBuffer(110000)
  const N = 58
  for (let k = 0; k < N; k++) {
    const t = k / (N - 1)
    const spec = {
      az: k * GOLDEN,
      R: 0.14 + 0.5 * Math.pow(t, 0.8) + 0.04 * rnd(),
      H: 1.0 - 0.12 * t + 0.08 * rnd(),
      span: lerp(1.5, 0.95, t),
      close: lerp(0.7, 0.05, Math.pow(t, 0.8)),
      flare: 0.2 * Math.pow(t, 2.2),
      ruffle: 0.06 + 0.07 * t,
      ruffleFreq: 7 + 6 * rnd(),
      swirl: 0.35 * (1 - t),
      seed: seed + k,
    }
    const color: ColorFn = (c, out) => {
      const n = vnoise(c.u * 5, c.v * 4, k)
      mix(pal.deep, pal.mid, smoothstep(0, 0.6, c.u) * (0.45 + 0.55 * t) + 0.15 * n, out)
      mix(out, pal.rim, smoothstep(0.55, 1, c.u) * 0.8 + smoothstep(0.65, 1, Math.abs(c.v)) * 0.2, out)
      if (c.side < 0) mix(out, pal.deep, 0.3, out)
      const ao = 0.42 + 0.58 * smoothstep(0.03, 0.6, c.u)
      out[0] *= ao; out[1] *= ao; out[2] *= ao
      const pt = 0.9 + 0.2 * frac(Math.sin(k * 12.9898) * 43758.5)
      out[0] *= pt; out[1] *= pt; out[2] *= pt
      jit(out, c.r, 0.12)
    }
    emitSurface(buf, {
      fn: roseSurface(spec), color, count: Math.round((700 + 2300 * t) * quality), rnd, size: 1.15, thick: 0.006,
      flex: (u) => 0.15 + 0.7 * u * t, open: (u) => u * (0.2 + 0.8 * t), frontFrac: 0.62,
      orderBase: 0.1 + 0.4 * t, orderScale: 0.5,
    })
  }
  const gold = hex('#e8b53c'), gold2 = hex('#f6d77a')
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.28, r = 0.05 + 0.1 * rnd()
    emitTube(buf, {
      curve: (t, o) => { o[0] = Math.cos(a) * (r + 0.05 * t); o[1] = 0.85 + 0.2 * t; o[2] = Math.sin(a) * (r + 0.05 * t) },
      radius: (t) => (t > 0.8 ? 0.012 : 0.004), count: Math.round(38 * quality), rnd, size: 0.9,
      color: (c, out) => mix(gold, gold2, c.r(), out), flex: () => 0.4,
    })
  }
  return { name: 'Peony', points: buf.finish(seed), radius: 1.05, height: 0.55 }
}

/* ============================== TULIP ============================== */

export const TULIP_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Sunset', swatch: '#f0743a' },
  { id: 1, name: 'Blush pink', swatch: '#f4b6c8' },
  { id: 2, name: 'Burgundy', swatch: '#6e1431' },
  { id: 3, name: 'Butter', swatch: '#f6dd7b' },
]
const TULIP_PAL: { base: RGB; body: RGB; tip: RGB }[] = [
  { base: hex('#f7c24c'), body: hex('#f0743a'), tip: hex('#d93a2b') },
  { base: hex('#fdf1ef'), body: hex('#f4b6c8'), tip: hex('#e684a3') },
  { base: hex('#8a2a47'), body: hex('#6e1431'), tip: hex('#3a0a1c') },
  { base: hex('#fff7d8'), body: hex('#f6dd7b'), tip: hex('#eab93a') },
]

export function buildTulip(variant = 0, quality = 1, seed = 23): FlowerGeom {
  const rnd = mulberry32(seed * 1237 + variant)
  const pal = TULIP_PAL[variant % TULIP_PAL.length]
  const buf = new PointBuffer(40000)
  for (let k = 0; k < 6; k++) {
    const inner = k >= 3
    const az = (k % 3) * ((Math.PI * 2) / 3) + (inner ? Math.PI / 3 : 0)
    const fn = cupSurface({
      az, baseR: 0.04, rimR: inner ? 0.15 : 0.19, y0: 0, h: inner ? 1.0 : 1.08, span: inner ? 1.12 : 1.0,
      curve: 1, lift: 1, roll: 0, ruffle: 0.004, ruffleFreq: 6, roundPow: 4, hump: inner ? 0.2 : 0.23, tip: 0.35, ridge: 0.015, seed: seed + k,
    })
    const color: ColorFn = (c, out) => {
      const n = vnoise(c.u * 5, c.v * 6, k + variant)
      mix(pal.base, pal.body, smoothstep(0.0, 0.5, c.u), out)
      mix(out, pal.tip, smoothstep(0.7, 1, c.u) * 0.55 + Math.exp(-(c.v * c.v) / 0.05) * 0.2 * (1 - c.u), out)
      mix(out, pal.base, smoothstep(0.7, 1, Math.abs(c.v)) * 0.25, out)
      // feathered flame streaks
      const f = Math.pow(Math.abs(Math.sin(c.v * 12 + n * 4)), 6)
      mix(out, pal.tip, f * 0.14 * smoothstep(0.3, 0.9, c.u), out)
      if (c.side < 0) mix(out, pal.body, 0.25, out)
      jit(out, c.r, 0.12)
    }
    emitSurface(buf, {
      fn, color, count: Math.round(5400 * quality), rnd, size: 1, thick: 0.005, flex: (u) => 0.1 + 0.3 * u, open: (u) => u * (inner ? 0.5 : 0.8),
      frontFrac: 0.55, orderScale: 0.7, orderBase: inner ? 0.15 : 0,
    })
  }
  const dark = hex('#2c1a2a'), pol = hex('#e7c04a')
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.28
    emitTube(buf, {
      curve: (t, o) => { o[0] = Math.cos(a) * 0.1 * (1 + t * 0.4); o[1] = 0.1 + 0.55 * t; o[2] = Math.sin(a) * 0.1 * (1 + t * 0.4) },
      radius: (t) => (t > 0.82 ? 0.016 : 0.005), count: Math.round(260 * quality), rnd, size: 0.9, flex: () => 0.1,
      color: (c, out) => mix(dark, pol, c.t > 0.82 ? 0.15 : 0.4 * c.r(), out),
    })
  }
  return { name: 'Tulip', points: buf.finish(seed), radius: 0.4, height: 1.1 }
}

/* ============================== ORCHID ============================== */

export const ORCHID_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Pure white', swatch: '#f7f3ee' },
  { id: 1, name: 'Pale pink', swatch: '#f1cfdb' },
  { id: 2, name: 'Lilac', swatch: '#c3a6d6' },
]
const ORCHID_PAL: { petal: RGB; edge: RGB; vein: RGB; lip: RGB; throat: RGB }[] = [
  { petal: hex('#fbf8f3'), edge: hex('#fffefb'), vein: hex('#d9b8cf'), lip: hex('#b04f8e'), throat: hex('#f0c24a') },
  { petal: hex('#f3d5e0'), edge: hex('#fceaf0'), vein: hex('#cf7fa6'), lip: hex('#a8326f'), throat: hex('#f1c14b') },
  { petal: hex('#cdb4de'), edge: hex('#ece0f4'), vein: hex('#8d5fb0'), lip: hex('#6c2d8f'), throat: hex('#f0cd62') },
]

function orchidFlower(buf: PointBuffer, rnd: () => number, pal: (typeof ORCHID_PAL)[number], q: number, seed: number, m0: Matrix4) {
  const parts: { th: number; L: number; W: number; kind: 'petal' | 'sepal' | 'lip'; n: number }[] = [
    { th: 0, L: 0.6, W: 0.24, kind: 'sepal', n: 5200 },
    { th: Math.PI / 2 + 0.08, L: 0.66, W: 0.5, kind: 'petal', n: 9500 },
    { th: -Math.PI / 2 - 0.08, L: 0.66, W: 0.5, kind: 'petal', n: 9500 },
    { th: Math.PI * 0.82, L: 0.56, W: 0.24, kind: 'sepal', n: 5000 },
    { th: -Math.PI * 0.82, L: 0.56, W: 0.24, kind: 'sepal', n: 5000 },
    { th: Math.PI, L: 0.36, W: 0.2, kind: 'lip', n: 5200 },
  ]
  for (const p of parts) {
    const spec = petalDefaults({
      L: p.L, W: p.W, peakU: p.kind === 'petal' ? 0.6 : 0.5, tipSharp: p.kind === 'petal' ? 0.5 : 0.65, baseW: 0.12,
      pitch0: p.kind === 'lip' ? 0.55 : 0.12, bend: p.kind === 'lip' ? -0.9 : -0.12, twist: 0.08, fold: 0.01, cup: p.kind === 'petal' ? 0.12 : 0.18,
      roll: p.kind === 'lip' ? 0.5 : 0.04, ruffle: 0.004, ruffleFreq: 4, wave: 0.02, noise: 0.0015, seed: seed + p.th,
    })
    const color: ColorFn = (c, out) => {
      const av = Math.abs(c.v)
      if (p.kind === 'lip') {
        mix(pal.lip, pal.petal, smoothstep(0.55, 1, c.u) * 0.5, out)
        mix(out, pal.throat, smoothstep(0.3, 0, c.u) * 0.9, out)
        mix(out, pal.vein, Math.pow(Math.abs(Math.sin(c.v * 14)), 8) * 0.25, out)
      } else {
        mix(pal.petal, pal.edge, smoothstep(0.5, 1, av) * 0.55, out)
        mix(out, pal.vein, Math.pow(Math.abs(Math.sin((c.v * 7 + c.u * 0.8) * Math.PI)), 10) * 0.24 * (1 - c.u) + (1 - smoothstep(0, 0.2, c.u)) * 0.3, out)
        mix(out, pal.throat, smoothstep(0.1, 0, c.u) * 0.4, out)
      }
      if (c.side < 0) mix(out, pal.petal, 0.3, out)
      jit(out, c.r, 0.08)
    }
    buf.m = m0.clone().multiply(rotY(p.th)).multiply(new Matrix4().makeTranslation(0.03, 0, 0))
    emitSurface(buf, {
      fn: petalSurface(spec), color, count: Math.round(p.n * q), rnd, size: 1.05, thick: 0.004, flex: (u) => 0.15 + 0.6 * u, open: (u) => 0.4 * u,
      frontFrac: 0.65, orderScale: 0.7,
    })
  }
  // column
  const colu = hex('#f4efe0'), colT = hex('#f1c14b')
  buf.m = m0
  emitTube(buf, {
    curve: (t, o) => { o[0] = -0.02 * t; o[1] = 0.03 + 0.1 * t; o[2] = 0 }, radius: () => 0.028, count: Math.round(420 * q), rnd, size: 0.9, flex: () => 0.1,
    color: (c, out) => mix(colu, colT, c.t * 0.5, out),
  })
  buf.m = null
}

export function buildOrchid(variant = 0, quality = 1, seed = 24): FlowerGeom {
  const rnd = mulberry32(seed * 7001 + variant)
  const pal = ORCHID_PAL[variant % ORCHID_PAL.length]
  const buf = new PointBuffer(200000)
  const stemC = hex('#7b9a58'), stemC2 = hex('#c7d18a')
  const stem = (t: number, o: number[]) => {
    // arching spray, +Y up at the base, arching to +X
    o[0] = 0.9 * Math.pow(t, 1.6)
    o[1] = 1.55 * Math.sin(t * 1.35)
    o[2] = 0.08 * Math.sin(t * 3)
  }
  emitTube(buf, {
    curve: stem, radius: (t) => 0.017 - 0.008 * t, count: Math.round(3200 * quality), rnd, flex: (t) => 0.1 + 0.8 * t, order: (t) => t,
    color: (c, out) => mix(stemC, stemC2, c.t * 0.6 + 0.15 * c.r(), out),
  })
  const P = [0, 0, 0], Q = [0, 0, 0]
  const nF = 5
  for (let i = 0; i < nF; i++) {
    const t = 0.32 + (i / (nF - 1)) * 0.6
    stem(t, P); stem(Math.min(1, t + 0.01), Q)
    const dir = new Vector3(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]).normalize()
    // flower faces outward (+Z) with its "up" tracking the stem
    const side = i % 2 === 0 ? 1 : -1
    const z = new Vector3(0.0, 0.2, side)
    const x = dir.clone().negate()
    const y = new Vector3().crossVectors(z, x).normalize()
    const z2 = new Vector3().crossVectors(x, y).normalize()
    const s = 0.62 - 0.07 * i
    const m = new Matrix4().makeBasis(x, z2, y).setPosition(P[0] + side * 0.1, P[1], P[2] + side * 0.04)
    // flower local +Y is the face normal: rotate so +Y -> z2
    const mat = new Matrix4().multiplyMatrices(m, new Matrix4().makeScale(s, s, s))
    orchidFlower(buf, rnd, pal, quality * 0.7, seed + i, mat)
  }
  // buds at the tip
  const budC = hex('#d9e3b0'), budP = pal.petal
  for (let i = 0; i < 3; i++) {
    const t = 0.94 + i * 0.03
    stem(Math.min(1, t), P)
    const r = 0.07 - i * 0.015
    emitTube(buf, {
      curve: (tt, o) => { o[0] = P[0] + 0.02 * i; o[1] = P[1] + 0.02 + tt * 0.1; o[2] = P[2] + 0.04 * i },
      radius: (tt) => r * Math.sin(Math.PI * Math.min(1, tt * 0.95 + 0.05)), count: Math.round(420 * quality), rnd, size: 0.9, flex: () => 0.6,
      color: (c, out) => mix(budC, budP, c.t, out),
    })
  }
  return { name: 'Phalaenopsis orchid', points: buf.finish(seed), radius: 1.3, height: 1.6 }
}

/* ============================== HYDRANGEA ============================== */

export const HYDRANGEA_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Cloud blue', swatch: '#8fb0e0' },
  { id: 1, name: 'Lavender', swatch: '#b8a2dc' },
  { id: 2, name: 'Snow', swatch: '#f4f3ee' },
  { id: 3, name: 'Rose', swatch: '#eba2bd' },
]
const HYD_PAL: RGB[][] = [
  [hex('#7ea2dc'), hex('#a9c1ec'), hex('#6c8fcf'), hex('#c6d6f2')],
  [hex('#a791d4'), hex('#c7b6e8'), hex('#8f78c2'), hex('#e0d4f4')],
  [hex('#f4f3ee'), hex('#e6ebe4'), hex('#fbfaf5'), hex('#d4e0d0')],
  [hex('#e891b0'), hex('#f5bcd0'), hex('#d4739a'), hex('#fbdbe6')],
]

export function buildHydrangea(variant = 0, quality = 1, seed = 25): FlowerGeom {
  const rnd = mulberry32(seed * 911 + variant)
  const pal = HYD_PAL[variant % HYD_PAL.length]
  const buf = new PointBuffer(44000)
  const NF = 118
  const R = 0.66
  for (let i = 0; i < NF; i++) {
    const yv = 1 - (i / (NF - 1)) * 1.45 // from top, a bit more than a hemisphere
    const rr = Math.sqrt(Math.max(0, 1 - yv * yv))
    const th = i * GOLDEN
    const nrm = new Vector3(Math.cos(th) * rr, yv, Math.sin(th) * rr)
    const pos = nrm.clone().multiplyScalar(R * (0.96 + 0.08 * rnd()))
    // orient floret +Y along its sphere normal
    const up = nrm.clone()
    const ref = Math.abs(up.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
    const xAx = new Vector3().crossVectors(ref, up).normalize()
    const zAx = new Vector3().crossVectors(xAx, up).normalize()
    const base = new Matrix4().makeBasis(xAx, up, zAx).setPosition(pos)
    const baseCol = pal[Math.floor(rnd() * pal.length)]
    const floret = 0.82 + 0.4 * rnd()
    for (let p = 0; p < 4; p++) {
      const spec = petalDefaults({
        L: 0.16 * floret, W: 0.085 * floret, peakU: 0.55, tipSharp: 0.45, baseW: 0.2, pitch0: 0.32, bend: -0.5, twist: 0.1,
        fold: 0.004, cup: 0.2, roll: 0.02, ruffle: 0, wave: 0.02, noise: 0.001, seed: seed + i + p,
      })
      const color: ColorFn = (c, out) => {
        mix(baseCol, pal[(i + 1) % pal.length], 0.22 * vnoise(c.u * 4, c.v * 3, i), out)
        mix(out, [1, 1, 1], smoothstep(0.6, 1, Math.abs(c.v)) * 0.18, out)
        mix(out, hex('#c9d28a'), smoothstep(0.12, 0, c.u) * 0.7, out)
        if (c.side < 0) mix(out, baseCol, 0.2, out)
        jit(out, c.r, 0.14)
      }
      buf.m = base.clone().multiply(rotY((p / 4) * Math.PI * 2 + i)).multiply(new Matrix4().makeTranslation(0.012, 0, 0))
      emitSurface(buf, {
        fn: petalSurface(spec), color, count: Math.round(150 * quality), rnd, size: 0.8, thick: 0.003, flex: () => 0.25, open: (u) => 0.3 * u,
        frontFrac: 0.7, orderBase: 0.1 + 0.7 * (i / NF), orderScale: 0.18,
      })
    }
    buf.m = null
  }
  // shaded green core so the head reads as one mass
  const core = hex('#6f8d5a')
  for (let i = 0; i < Math.round(1500 * quality); i++) {
    const a = rnd() * 6.28, b = Math.acos(1 - 2 * rnd())
    const r = R * 0.8
    const x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a)
    if (y < -0.5) continue
    buf.push(x * r, y * r, z * r, x, y, z, core[0], core[1], core[2], rnd(), 0.9, 0.3, 0.3, 0, 0)
  }
  return { name: 'Hydrangea', points: buf.finish(seed), radius: 0.75, height: 0.7 }
}

/* ============================== ANEMONE ============================== */

export const ANEMONE_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'White', swatch: '#f7f5f1' },
  { id: 1, name: 'Blush', swatch: '#f0c0cb' },
  { id: 2, name: 'Deep purple', swatch: '#5a2a7a' },
]
const ANE_PAL: { petal: RGB; edge: RGB; base: RGB }[] = [
  { petal: hex('#fbf9f5'), edge: hex('#ffffff'), base: hex('#d7cfe6') },
  { petal: hex('#f2c5cf'), edge: hex('#fbe3e8'), base: hex('#b890b0') },
  { petal: hex('#6a3a8c'), edge: hex('#9a6cba'), base: hex('#2c1440') },
]

export function buildAnemone(variant = 0, quality = 1, seed = 26): FlowerGeom {
  const rnd = mulberry32(seed * 5099 + variant)
  const pal = ANE_PAL[variant % ANE_PAL.length]
  const buf = new PointBuffer(36000)
  const N = 8
  for (let k = 0; k < N; k++) {
    const layer = k % 2
    const spec = petalDefaults({
      L: 0.58 - 0.05 * layer, W: 0.3, peakU: 0.58, tipSharp: 0.42, baseW: 0.14, pitch0: 0.42 + 0.2 * layer, bend: -0.5, twist: 0.12 + 0.1 * layer,
      fold: 0.012, cup: 0.18, roll: 0.05, ruffle: 0.008, ruffleFreq: 5, wave: 0.03, noise: 0.002, seed: seed + k,
    })
    const color: ColorFn = (c, out) => {
      mix(pal.petal, pal.edge, smoothstep(0.55, 1, Math.abs(c.v)) * 0.5 + smoothstep(0.75, 1, c.u) * 0.2, out)
      mix(out, pal.base, smoothstep(0.35, 0, c.u) * 0.85, out)
      mix(out, pal.base, Math.pow(Math.abs(Math.sin(c.v * 9)), 12) * 0.12, out)
      if (c.side < 0) mix(out, pal.petal, 0.25, out)
      jit(out, c.r, 0.1)
    }
    buf.m = rotY((k / N) * Math.PI * 2 + layer * 0.3).multiply(new Matrix4().makeTranslation(0.07, 0.0 + 0.02 * layer, 0))
    emitSurface(buf, {
      fn: petalSurface(spec), color, count: Math.round(3300 * quality), rnd, size: 1, thick: 0.005, flex: (u) => 0.1 + 0.6 * u, open: (u) => 0.5 * u,
      frontFrac: 0.62, orderBase: layer * 0.12, orderScale: 0.7,
    })
    buf.m = null
  }
  // dark domed heart
  const heart = hex('#1c1024'), heart2 = hex('#463060')
  for (let i = 0; i < Math.round(3200 * quality); i++) {
    const a = rnd() * 6.28, b = Math.acos(1 - rnd()) // upper hemisphere
    const r = 0.15 * (0.92 + 0.12 * rnd())
    const x = Math.sin(b) * Math.cos(a), y = Math.cos(b), z = Math.sin(b) * Math.sin(a)
    const c = mix(heart, heart2, rnd() * rnd())
    buf.push(x * r, y * r * 0.9 + 0.03, z * r, x, y, z, c[0], c[1], c[2], rnd(), 1.0, 0.1, 0.1, 0, 0)
  }
  // stamen halo
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * 6.28 + rnd() * 0.1
    emitTube(buf, {
      curve: (t, o) => { o[0] = Math.cos(a) * (0.09 + 0.16 * t); o[1] = 0.04 + 0.1 * Math.sin(t * 2); o[2] = Math.sin(a) * (0.09 + 0.16 * t) },
      radius: (t) => (t > 0.85 ? 0.01 : 0.0035), count: Math.round(34 * quality), rnd, size: 0.85, flex: () => 0.3,
      color: (c, out) => mix(heart2, c.t > 0.85 ? hex('#1a0e22') : hex('#6a5090'), 0.5, out),
    })
  }
  return { name: 'Anemone', points: buf.finish(seed), radius: 0.7, height: 0.25 }
}

/* ============================== WILDFLOWERS ============================== */

export const WILD_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Meadow mix', swatch: '#e9b2c8' },
  { id: 1, name: 'Golden hour', swatch: '#f0c35a' },
  { id: 2, name: 'Dusk', swatch: '#a99ad4' },
]
const WILD_PAL: RGB[][] = [
  [hex('#f1b7cd'), hex('#fbf4ec'), hex('#c9a2e0'), hex('#f7d56a')],
  [hex('#f4c95d'), hex('#f08a4b'), hex('#fff1c2'), hex('#e56a58')],
  [hex('#a99ad4'), hex('#d4c7f0'), hex('#f3ecf9'), hex('#7a6cb8')],
]

export function buildWildflowers(variant = 0, quality = 1, seed = 27): FlowerGeom {
  const rnd = mulberry32(seed * 8009 + variant)
  const pal = WILD_PAL[variant % WILD_PAL.length]
  const buf = new PointBuffer(30000)
  const stemA = hex('#4e7a3c'), stemB = hex('#a2c46a')
  const NS = 11
  for (let s = 0; s < NS; s++) {
    const ax = (rnd() - 0.5) * 1.5, az = (rnd() - 0.5) * 0.9
    const h = 1.0 + 0.9 * rnd()
    const curve = (t: number, o: number[]) => {
      o[0] = ax * t * t + 0.05 * Math.sin(t * 5 + s)
      o[1] = h * t
      o[2] = az * t * t
    }
    emitTube(buf, {
      curve, radius: () => 0.009, count: Math.round(520 * quality), rnd, size: 0.8, flex: (t) => t * t, order: (t) => t,
      color: (c, out) => mix(stemA, stemB, c.t * 0.6 + 0.2 * c.r(), out),
    })
    const tip = [0, 0, 0]; curve(1, tip)
    const kind = s % 3
    const col = pal[s % pal.length]
    const nP = kind === 0 ? 8 : 5
    for (let p = 0; p < nP; p++) {
      const spec = petalDefaults({
        L: kind === 0 ? 0.17 : 0.13, W: kind === 0 ? 0.034 : 0.065, peakU: kind === 0 ? 0.6 : 0.5, tipSharp: 0.55, baseW: 0.2, pitch0: 0.3, bend: -0.35, twist: 0.05,
        fold: 0.002, cup: 0.15, roll: 0, ruffle: 0, wave: 0, noise: 0.001, seed: seed + s * 7 + p,
      })
      const color: ColorFn = (c, out) => {
        mix(col, [1, 1, 1], smoothstep(0.6, 1, c.u) * 0.2, out)
        mix(out, hex('#f7d56a'), smoothstep(0.15, 0, c.u) * 0.6, out)
        jit(out, c.r, 0.12)
      }
      buf.m = new Matrix4().makeTranslation(tip[0], tip[1], tip[2]).multiply(rotY((p / nP) * Math.PI * 2 + s)).multiply(new Matrix4().makeTranslation(0.02, 0, 0))
      emitSurface(buf, { fn: petalSurface(spec), color, count: Math.round((kind === 0 ? 120 : 180) * quality), rnd, size: 1, thick: 0.002, flex: () => 0.6, open: (u) => 0.3 * u, orderBase: 0.5, orderScale: 0.4 })
      buf.m = null
    }
    // heart
    for (let i = 0; i < Math.round(60 * quality); i++) {
      const a = rnd() * 6.28, r = 0.025 * Math.sqrt(rnd())
      const c = mix(hex('#e8b53c'), hex('#6a3a1a'), rnd() * 0.5)
      buf.push(tip[0] + Math.cos(a) * r, tip[1] + 0.012, tip[2] + Math.sin(a) * r, 0, 1, 0, c[0], c[1], c[2], rnd(), 0.9, 0.6, 0.55, 0, 0)
    }
  }
  // grass seed + floating pollen motes
  for (let i = 0; i < Math.round(500 * quality); i++) {
    const c = mix(hex('#f7e8a8'), hex('#fffdf0'), rnd())
    buf.push((rnd() - 0.5) * 2.4, 0.2 + rnd() * 2.2, (rnd() - 0.5) * 1.2, 0, 1, 0, c[0], c[1], c[2], rnd(), 0.55 + 0.5 * rnd(), 1, 0.6, 0, 0)
  }
  return { name: 'Wildflowers', points: buf.finish(seed), radius: 1.1, height: 2.0 }
}

/* ============================== PEACE LILY (potted) ============================== */

export const PEACE_VARIANTS: VariantInfo[] = [{ id: 0, name: 'Terracotta pot', swatch: '#b5623f' }]

export function buildPeaceLily(_variant = 0, quality = 1, seed = 28): FlowerGeom {
  const rnd = mulberry32(seed * 4421)
  const buf = new PointBuffer(36000)
  // pot (lathe)
  const terra = hex('#b8643f'), terraD = hex('#8c4429'), terraL = hex('#d68a5f'), soil = hex('#2a1b13')
  const potFn = (u: number, v: number, o: number[]) => {
    const a = v * Math.PI
    const y = -0.62 + u * 0.62
    const rim = smoothstep(0.88, 0.94, u) * (1 - smoothstep(0.97, 1, u))
    const r = 0.34 + 0.12 * u + 0.04 * rim
    o[0] = Math.cos(a) * r; o[1] = y; o[2] = Math.sin(a) * r
  }
  const potColor: ColorFn = (c, out) => {
    mix(terraD, terra, smoothstep(0, 0.6, c.u), out)
    mix(out, terraL, smoothstep(0.88, 1, c.u) * 0.6, out)
    mix(out, terraD, vnoise(c.u * 30, c.v * 10, 3) * 0.18, out)
    jit(out, c.r, 0.12)
  }
  emitSurface(buf, { fn: potFn, color: potColor, count: Math.round(13000 * quality), rnd, size: 1.1, thick: 0.004, flex: () => 0, open: () => 0, vDomain: [-1, 1], frontFrac: 0.6, orderScale: 0.4, flip: true })
  // soil
  for (let i = 0; i < Math.round(1400 * quality); i++) {
    const a = rnd() * 6.28, r = 0.44 * Math.sqrt(rnd())
    const c = mix(soil, hex('#4a3426'), rnd())
    buf.push(Math.cos(a) * r, 0.0, Math.sin(a) * r, 0, 1, 0, c[0], c[1], c[2], rnd(), 0.9, 0, 0.1, 0, 0)
  }
  // leaves
  const leafHandle = (k: number) => buildLeaf(quality, seed + k, {
    L: 1.25 + 0.3 * rnd(), W: 0.42, peak: 0.45, pitch0: 1.1 + 0.2 * rnd(), bend: -1.3, count: 3400,
    deep: hex('#143a22'), mid: hex('#2a6a38'), light: hex('#6fa860'), rib: hex('#a9cf86'), back: hex('#4d8658'),
  })
  const NL = 9
  for (let k = 0; k < NL; k++) {
    const lf = leafHandle(k)
    const az = (k / NL) * Math.PI * 2 + rnd() * 0.5
    const m = rotY(az).multiply(new Matrix4().makeTranslation(0.05, 0.02, 0))
    for (let i = 0; i < lf.points.count; i++) {
      const i3 = i * 3, i4 = i * 4, i2 = i * 2
      buf.m = m
      buf.push(lf.points.pos[i3], lf.points.pos[i3 + 1], lf.points.pos[i3 + 2], lf.points.nor[i3], lf.points.nor[i3 + 1], lf.points.nor[i3 + 2],
        lf.points.col[i3], lf.points.col[i3 + 1], lf.points.col[i3 + 2], lf.points.a[i4], lf.points.a[i4 + 1], lf.points.a[i4 + 2], lf.points.a[i4 + 3], lf.points.b[i2], lf.points.b[i2 + 1])
    }
    buf.m = null
  }
  // spathes + spadix
  const spW = hex('#f9f8f1'), spG = hex('#d9e8c9'), spadix = hex('#e8dfa0'), spadixD = hex('#b8a85a')
  for (let k = 0; k < 2; k++) {
    const az = Math.PI / 2 + (k ? -0.8 : 0.45)
    const h = 1.0 + 0.55 * k
    const stem = (t: number, o: number[]) => {
      o[0] = Math.cos(az) * 0.22 * t * t
      o[1] = h * t
      o[2] = Math.sin(az) * 0.22 * t * t
    }
    emitTube(buf, { curve: stem, radius: () => 0.012, count: Math.round(650 * quality), rnd, size: 0.85, flex: (t) => t, order: (t) => t, color: (c, out) => mix(hex('#4e7a3c'), hex('#8ab35c'), c.t, out) })
    const tip = [0, 0, 0]; stem(1, tip)
    const spec = petalDefaults({ L: 0.9 - 0.1 * k, W: 0.36, peakU: 0.42, tipSharp: 0.75, baseW: 0.12, pitch0: 1.3, bend: -0.4, twist: 0.05, fold: 0.03, foldW: 0.2, cup: 0.3, roll: 0.02, ruffle: 0.004, wave: 0.02, noise: 0.002, seed: seed + k })
    const color: ColorFn = (c, out) => {
      mix(spW, spG, smoothstep(0.4, 0, c.u) * 0.8 + Math.exp(-(c.v * c.v) / 0.01) * 0.2, out)
      if (c.side < 0) mix(out, spG, 0.35, out)
      jit(out, c.r, 0.07)
    }
    buf.m = new Matrix4().makeTranslation(tip[0], tip[1], tip[2]).multiply(rotY(az + Math.PI))
    emitSurface(buf, { fn: petalSurface(spec), color, count: Math.round(5200 * quality), rnd, size: 1, thick: 0.004, flex: (u) => 0.2 + 0.7 * u, open: () => 0.1, frontFrac: 0.6 })
    buf.m = null
    emitTube(buf, {
      curve: (t, o) => { o[0] = tip[0] + Math.cos(az + Math.PI) * 0.06 * t; o[1] = tip[1] + 0.02 + 0.34 * t; o[2] = tip[2] + Math.sin(az + Math.PI) * 0.06 * t },
      radius: () => 0.026, count: Math.round(900 * quality), rnd, size: 0.95, flex: (t) => 0.6 + t * 0.4, order: (t) => 0.5 + 0.4 * t,
      color: (c, out) => mix(spadix, spadixD, 0.45 * c.r(), out),
    })
  }
  return { name: 'Peace lily', points: buf.finish(seed), radius: 1.1, height: 1.9 }
}

void LineBuffer
void lerp
