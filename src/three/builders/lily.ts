import { Matrix4 } from 'three'
import type { ColorFn, RGB } from '../core'
import {
  LineBuffer, PointBuffer, clamp, emitSurface, emitTube, hex, mix, mulberry32, smoothstep, vnoise,
} from '../core'
import { petalDefaults, petalSurface } from '../petal'
import type { FlowerGeom, VariantInfo } from '../types'

interface LilyPalette {
  deep: RGB; rose: RGB; pale: RGB; white: RGB; spot: RGB; nectar: RGB; backPink: RGB; backGreen: RGB
}

const PAL: LilyPalette[] = [
  { deep: hex('#8a0a2c'), rose: hex('#d9446f'), pale: hex('#f6c3d1'), white: hex('#fff1f4'), spot: hex('#3f061c'), nectar: hex('#e6a63a'), backPink: hex('#b57089'), backGreen: hex('#8aa56a') },
  { deep: hex('#b0245a'), rose: hex('#e8689a'), pale: hex('#fbd0e0'), white: hex('#fff5f8'), spot: hex('#5a0f34'), nectar: hex('#eab04a'), backPink: hex('#c78aa0'), backGreen: hex('#93ab74') },
  { deep: hex('#d4809c'), rose: hex('#f0b3c5'), pale: hex('#fde5ed'), white: hex('#fffafb'), spot: hex('#8a3c5a'), nectar: hex('#edc062'), backPink: hex('#d9b0bd'), backGreen: hex('#a2b585') },
  { deep: hex('#d8b062'), rose: hex('#f6eddc'), pale: hex('#fffaf0'), white: hex('#ffffff'), spot: hex('#a8661f'), nectar: hex('#e8aa3e'), backPink: hex('#e6dcc6'), backGreen: hex('#b4c18f') },
]

export const LILY_VARIANTS: VariantInfo[] = [
  { id: 0, name: 'Crimson', swatch: '#b8264b' },
  { id: 1, name: 'Rose', swatch: '#e8689a' },
  { id: 2, name: 'Blush', swatch: '#f0b3c5' },
  { id: 3, name: 'Ivory & gold', swatch: '#f1e4c8' },
]

interface Spot { u: number; v: number; r: number }

function lilyColor(p: LilyPalette, seed: number, spots: Spot[], withered = 0): ColorFn {
  const faded: RGB = hex('#e3c27a')
  const tan: RGB = hex('#a9805a')
  const green: RGB = hex('#9db24a')
  const t: RGB = [0, 0, 0]
  return (c, out) => {
    const { u, v, side, r } = c
    const av = Math.abs(v)
    const n = vnoise(u * 7, v * 4.5, seed)
    if (side > 0) {
      mix(p.rose, p.deep, 0.1 + 0.2 * n, out)
      // crimson midrib streaking
      const m = Math.exp(-(v * v) / 0.1) * smoothstep(0.06, 0.34, u) * (1 - smoothstep(0.6, 0.98, u))
      const streak = 0.5 + 0.5 * Math.sin(v * 46 + n * 7)
      mix(out, p.deep, clamp(m * (0.5 + 0.5 * streak) * 1.1), out)
      // soft pale margins
      mix(out, p.pale, smoothstep(0.52, 1, av) * 0.82, out)
      // near-white tip highlights
      mix(out, p.white, smoothstep(0.78, 1, u) * (0.35 + 0.5 * n), out)
      // wine spots
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i]
        const d = Math.hypot(u - s.u, (v - s.v) * 0.34)
        if (d < s.r) mix(out, p.spot, clamp(1 - d / s.r) * 0.95, out)
      }
      // golden nectar throat + green star
      const g = smoothstep(0.34, 0.02, u) * smoothstep(1.05, 0.3, av)
      mix(out, p.nectar, g * 0.92, out)
      mix(out, green, smoothstep(0.1, 0.0, u) * 0.85, out)
      if (r() < 0.01) mix(out, p.white, 0.9, out)
    } else {
      mix(p.backPink, p.pale, smoothstep(0.4, 1, av) * 0.55, out)
      mix(out, p.backGreen, smoothstep(0.5, 0, u) * 0.75, out)
      mix(out, p.deep, Math.exp(-(v * v) / 0.03) * 0.28 * smoothstep(0.1, 0.4, u), out)
    }
    if (withered > 0) {
      mix(out, faded, withered * (0.25 + 0.45 * smoothstep(0.35, 1, u)) , out)
      mix(out, tan, withered * smoothstep(0.7, 1, av) * 0.6 + withered * smoothstep(0.85, 1, u) * 0.35, out)
      void t
    }
    const j = 0.9 + 0.2 * r()
    out[0] = clamp(out[0] * j); out[1] = clamp(out[1] * j); out[2] = clamp(out[2] * (0.96 + 0.1 * r()))
  }
}

function makeSpots(rnd: () => number, count: number): Spot[] {
  const s: Spot[] = []
  for (let i = 0; i < count; i++) {
    s.push({ u: 0.1 + 0.52 * rnd(), v: (rnd() * 2 - 1) * 0.72, r: 0.014 + 0.026 * rnd() })
  }
  return s
}

const ry = (a: number, tx = 0.03) => new Matrix4().makeRotationY(a).multiply(new Matrix4().makeTranslation(tx, 0, 0))

function addStamens(
  buf: PointBuffer, rnd: () => number, count: number, scale: number, opts: { n: number; limp?: number; dull?: boolean },
) {
  const filCol: RGB = hex('#d4df93'), filGold: RGB = hex('#ecd57e')
  const anther: RGB = hex('#e2761a'), antherDark: RGB = hex('#9e3f0e'), pollen: RGB = hex('#f7c940')
  const stigma: RGB = hex('#dbe36a'), pistilG: RGB = hex('#9fc25a')
  const limp = opts.limp ?? 0
  for (let k = 0; k < opts.n; k++) {
    const az = (k / opts.n) * Math.PI * 2 + (rnd() - 0.5) * 0.35
    const len = (0.9 + 0.22 * rnd()) * scale
    const lift = 0.3 - limp * 0.22
    const curve = (t: number, o: number[]) => {
      const R = 0.03 + 0.6 * Math.pow(t, 1.25) * len
      const y = 0.03 + lift * Math.sin(t * 1.9) * len
      const sw = 0.03 * Math.sin(t * 3.0 + k)
      o[0] = Math.cos(az) * R - Math.sin(az) * sw
      o[1] = y
      o[2] = Math.sin(az) * R + Math.cos(az) * sw
    }
    emitTube(buf, {
      curve, radius: () => 0.0052, count: Math.round(count * 0.4), rnd, tRange: [0, 0.85], size: 0.8,
      flex: (t) => 0.2 + t * 0.6, open: (t) => t * 0.3,
      color: (c, out) => { mix(filCol, filGold, c.t, out); out[0] *= 0.9 + 0.2 * c.r(); },
    })
    emitTube(buf, {
      curve,
      radius: (t) => 0.003 + 0.018 * Math.pow(Math.max(0, Math.sin(Math.PI * ((t - 0.83) / 0.17))), 0.6),
      count: Math.round(count * 0.6), rnd, tRange: [0.83, 1], size: 1.15,
      flex: (t) => 0.3 + t * 0.7, open: (t) => t * 0.3,
      color: (c, out) => {
        const q = c.r()
        mix(anther, antherDark, opts.dull ? 0.7 : 0.25 * q, out)
        if (q > 0.82) mix(out, pollen, 0.85, out)
      },
    })
  }
  // pistil
  const pa = rnd() * 6.28
  const pc = (t: number, o: number[]) => {
    const r = 0.22 * t * t
    o[0] = Math.cos(pa) * r
    o[1] = 0.04 + 0.5 * t * scale
    o[2] = Math.sin(pa) * r
  }
  emitTube(buf, {
    curve: pc, radius: (t) => 0.0068 + (t > 0.9 ? 0.015 * Math.sin(((t - 0.9) / 0.1) * Math.PI) : 0),
    count: Math.round(count * 1.1), rnd, size: 0.95, flex: (t) => 0.2 + 0.6 * t, open: () => 0.1,
    color: (c, out) => mix(pistilG, stigma, smoothstep(0.82, 1, c.t), out),
  })
}

function tepal(
  buf: PointBuffer, lb: LineBuffer, rnd: () => number, az: number, inner: boolean, count: number, pal: LilyPalette,
  seed: number, kind: 'open' | 'wilted', i: number,
) {
  const wilt = kind === 'wilted'
  const spec = petalDefaults(
    wilt
      ? {
          L: inner ? 0.88 : 0.95, W: inner ? 0.2 : 0.16, peakU: 0.42, pitch0: 0.28 + 0.1 * i, bend: -2.2 - 0.25 * i, bend3: -0.35,
          twist: 0.7 + 0.25 * i, fold: 0.04, cup: 0.22, roll: 0.5, ruffle: 0.035, ruffleFreq: 10, sag: -0.1, noise: 0.006, seed,
        }
      : inner
        ? { L: 0.97, W: 0.27, peakU: 0.46, pitch0: 0.82, bend: -1.55, twist: 0.3, fold: 0.05, cup: 0.12, roll: 0.22, ruffle: 0.03, ruffleFreq: 7, seed }
        : { L: 1.02, W: 0.2, peakU: 0.5, tipSharp: 0.72, pitch0: 0.55, bend: -1.3, twist: 0.22, fold: 0.06, cup: 0.14, roll: 0.2, ruffle: 0.014, ruffleFreq: 5, seed },
  )
  const fn = petalSurface(spec)
  const spots = makeSpots(rnd, wilt ? 8 : inner ? 30 : 20)
  const m = ry(az)
  buf.m = m
  lb.m = m
  emitSurface(buf, {
    fn, color: lilyColor(pal, seed, spots, wilt ? 0.8 : 0), count, rnd, size: 1, thick: 0.006,
    flex: (u) => 0.1 + 0.9 * u * u, open: (u) => 0.2 + 0.8 * u,
    orderBase: 0.1 + (inner ? 0.12 : 0), orderScale: 0.7,
    lines: { buf: lb, filaments: Math.round(count * 0.026), links: Math.round(count * 0.032), filLen: 0.11, filAlpha: 0.4, linkAlpha: 0.17 },
  })
  buf.m = null
  lb.m = null
}

export function buildLily(variant = 0, quality = 1, seed = 11): FlowerGeom {
  const rnd = mulberry32(seed * 7919 + variant)
  const pal = PAL[variant % PAL.length]
  const buf = new PointBuffer(90000)
  const lb = new LineBuffer(20000)
  const n = (k: number) => Math.max(200, Math.round(k * quality))
  for (let i = 0; i < 3; i++) tepal(buf, lb, rnd, (i / 3) * Math.PI * 2, false, n(11000), pal, seed + i * 3.1, 'open', i)
  for (let i = 0; i < 3; i++) tepal(buf, lb, rnd, (i / 3) * Math.PI * 2 + Math.PI / 3, true, n(13000), pal, seed + 10 + i * 3.1, 'open', i)
  addStamens(buf, rnd, n(1300), 1, { n: 6 })
  return { name: 'Lily', points: buf.finish(seed), lines: lb.finish(), radius: 1.05, height: 0.9 }
}

export function buildWiltedLily(quality = 1, seed = 31): FlowerGeom {
  const rnd = mulberry32(seed * 104729)
  const pal: LilyPalette = { ...PAL[0], rose: hex('#e0a0ad'), deep: hex('#b66a76'), pale: hex('#f0d0ca'), white: hex('#f6e6c9'), spot: hex('#7a4650') }
  const buf = new PointBuffer(50000)
  const lb = new LineBuffer(8000)
  const n = (k: number) => Math.max(200, Math.round(k * quality))
  for (let i = 0; i < 3; i++) tepal(buf, lb, rnd, (i / 3) * Math.PI * 2 + 0.2, false, n(6200), pal, seed + i * 2.3, 'wilted', i)
  for (let i = 0; i < 3; i++) tepal(buf, lb, rnd, (i / 3) * Math.PI * 2 + Math.PI / 3, true, n(6600), pal, seed + 9 + i * 2.3, 'wilted', i)
  addStamens(buf, rnd, n(700), 0.8, { n: 4, limp: 1, dull: true })
  return { name: 'Fading lily', points: buf.finish(seed), lines: lb.finish(), radius: 0.9, height: 0.6 }
}

export function buildLilyBud(quality = 1, seed = 41): FlowerGeom {
  const rnd = mulberry32(seed * 15485863)
  const buf = new PointBuffer(26000)
  const lb = new LineBuffer(2000)
  const n = (k: number) => Math.max(200, Math.round(k * quality))
  const base: RGB = hex('#6f9a40'), mid: RGB = hex('#a6c866'), tip: RGB = hex('#e3e29a'), blush: RGB = hex('#ecaab8'), rib: RGB = hex('#527f33')
  const color: ColorFn = (c, out) => {
    const { u, v, side, r } = c
    mix(base, mid, smoothstep(0, 0.6, u), out)
    mix(out, tip, smoothstep(0.82, 1, u) * 0.8, out)
    mix(out, blush, smoothstep(0.7, 1, u) * 0.45 * (0.5 + 0.5 * Math.sin(v * 5)), out)
    const ribs = Math.pow(Math.max(0, Math.cos(v * Math.PI * 3)), 6)
    mix(out, rib, ribs * 0.4 * (side > 0 ? 1 : 0.6), out)
    const j = 0.9 + 0.2 * r()
    out[0] *= j; out[1] *= j; out[2] *= j
  }
  for (let i = 0; i < 6; i++) {
    const spec = petalDefaults({
      L: 1.12, W: 0.2, peakU: 0.5, tipSharp: 0.9, pitch0: 1.2 + (i % 2) * 0.08, bend: 0.4 + (i % 2) * 0.1, twist: 0.5, fold: 0.03,
      cup: 0.35, roll: 0, rib: 0.014, ribFreq: 3, ruffle: 0.003, seed: seed + i,
    })
    const m = ry((i / 6) * Math.PI * 2 + (i % 2) * 0.12, 0.05)
    buf.m = m
    emitSurface(buf, {
      fn: petalSurface(spec), color, count: n(3300), rnd, size: 1, thick: 0.005, flex: (u) => 0.05 + 0.5 * u, open: () => 0,
      orderScale: 0.8,
    })
    buf.m = null
  }
  // sepal-like calyx: tiny green cap
  return { name: 'Lily bud', points: buf.finish(seed), lines: lb.finish(), radius: 0.35, height: 1.15 }
}
