import { Matrix4 } from 'three'
import type { ColorFn, CurveFn, RGB } from '../core'
import { LineBuffer, PointBuffer, bezier3, clamp, emitSurface, emitTube, hex, mix, mulberry32, smoothstep, vnoise } from '../core'
import { petalDefaults, petalSurface } from '../petal'
import type { FlowerGeom } from '../types'

const G_DEEP = hex('#1e4a2b'), G_MID = hex('#3f7d3c'), G_LIGHT = hex('#93bd5c'), G_RIB = hex('#c3d985'), G_BACK = hex('#6f9f6c')

export interface LeafOpts {
  L?: number; W?: number; peak?: number; pitch0?: number; bend?: number; twist?: number; wave?: number
  deep?: RGB; mid?: RGB; light?: RGB; rib?: RGB; back?: RGB; count?: number; glossy?: boolean
}

/** a curved, folded leaf: base at origin, running along +X, up is +Y */
export function buildLeaf(quality = 1, seed = 5, o: LeafOpts = {}): FlowerGeom {
  const rnd = mulberry32(seed * 6271 + 3)
  const buf = new PointBuffer(9000)
  const lb = new LineBuffer(2000)
  const deep = o.deep ?? G_DEEP, mid = o.mid ?? G_MID, light = o.light ?? G_LIGHT, rib = o.rib ?? G_RIB, back = o.back ?? G_BACK
  const spec = petalDefaults({
    L: o.L ?? 2.3, W: o.W ?? 0.2, peakU: o.peak ?? 0.36, tipSharp: 0.85, baseW: 0.1,
    pitch0: o.pitch0 ?? 0.95, bend: o.bend ?? -1.9, twist: o.twist ?? 0.25, fold: 0.05, foldW: 0.12, cup: 0.35, roll: 0.0,
    ruffle: 0.012, ruffleFreq: 5, ruffleStart: 0.4, wave: 0.05, noise: 0.003, seed,
  })
  const fn = petalSurface(spec)
  const color: ColorFn = (c, out) => {
    const { u, v, side, r } = c
    const av = Math.abs(v)
    const n = vnoise(u * 8, v * 5, seed)
    mix(deep, mid, smoothstep(0, 0.45, u) * (0.7 + 0.3 * n), out)
    mix(out, light, smoothstep(0.35, 1, av) * 0.55 + smoothstep(0.82, 1, u) * 0.3, out)
    // parallel veins
    const vein = Math.pow(Math.abs(Math.sin((u * 14 + av * 2.2) * Math.PI)), 12)
    mix(out, light, vein * 0.18, out)
    // narrow central rib
    mix(out, rib, Math.exp(-(v * v) / 0.004) * (1 - smoothstep(0.7, 1, u)) * 0.85, out)
    if (side < 0) mix(out, back, 0.55, out)
    const j = 0.88 + 0.24 * r()
    out[0] *= j; out[1] *= j; out[2] *= j
  }
  const count = Math.round((o.count ?? 8200) * quality)
  emitSurface(buf, {
    fn, color, count, rnd, size: 1, thick: 0.005, flex: (u) => 0.2 + 0.8 * u, open: () => 0, orderScale: 0.9,
    lines: { buf: lb, filaments: Math.round(count * 0.012), links: Math.round(count * 0.012), filLen: 0.07, filAlpha: 0.25, linkAlpha: 0.12 },
  })
  return { name: 'Leaf', points: buf.finish(seed), lines: lb.finish(), radius: (o.L ?? 2.3) * 0.7, height: 1 }
}

/** a free-form stem between two points through two control points */
export function buildStem(
  p0: number[], p1: number[], p2: number[], p3: number[], quality = 1, seed = 3, rBottom = 0.04, rTop = 0.026, count = 5200,
): FlowerGeom {
  const rnd = mulberry32(seed * 977 + 1)
  const buf = new PointBuffer(Math.round(count * quality) + 8)
  const curve = bezier3(p0, p1, p2, p3)
  const lo = hex('#2b5a2f'), hi = hex('#8cb856'), stripe = hex('#a8cc72')
  emitTube(buf, {
    curve, radius: (t) => rBottom + (rTop - rBottom) * t, count: Math.round(count * quality), rnd, size: 1,
    flex: (t) => 0.05 + 0.9 * t * t, order: (t) => t,
    color: (c, out) => {
      mix(lo, hi, 0.35 + 0.4 * Math.sin(c.th * 2 + c.t * 3) * 0.5 + 0.25 * c.r(), out)
      mix(out, stripe, Math.pow(Math.max(0, Math.sin(c.th * 5)), 10) * 0.35, out)
    },
  })
  return { name: 'Stem', points: buf.finish(seed), radius: 0.05, height: 1 }
}

/** unit stem running from the flower (y=0) down to y=-1, scaled by object scale.y */
export function buildUnitStem(quality = 1, seed = 3, count = 1800): FlowerGeom {
  const rnd = mulberry32(seed * 313 + 9)
  const n = Math.round(count * quality)
  const buf = new PointBuffer(n + 8)
  const curve: CurveFn = (t, o) => {
    o[0] = 0.05 * Math.sin(t * Math.PI * 1.2 + seed)
    o[1] = -t
    o[2] = 0.04 * Math.sin(t * Math.PI * 0.9 + seed * 2)
  }
  const lo = hex('#2b5a2f'), hi = hex('#8cb856')
  emitTube(buf, {
    curve, radius: () => 0.022, count: n, rnd, size: 1, flex: (t) => 0.05 + 0.5 * (1 - t), order: (t) => 1 - t,
    color: (c, out) => { mix(lo, hi, 0.3 + 0.5 * c.r(), out) },
  })
  return { name: 'Stem', points: buf.finish(seed), radius: 0.04, height: 1 }
}

/** eucalyptus-like sprig used by the bouquet builder */
export function buildFoliage(quality = 1, seed = 17): FlowerGeom {
  const rnd = mulberry32(seed * 40503)
  const buf = new PointBuffer(14000)
  const lb = new LineBuffer(2000)
  const stemCol = hex('#6f8a62'), leafA = hex('#7fa393'), leafB = hex('#b5cbb6'), leafC = hex('#4f7a68')
  const stemCurve: CurveFn = (t, o) => {
    o[0] = 0.18 * Math.sin(t * 2.4)
    o[1] = 1.15 * t
    o[2] = 0.06 * Math.sin(t * 3.1)
  }
  emitTube(buf, {
    curve: stemCurve, radius: (t) => 0.014 - 0.007 * t, count: Math.round(1600 * quality), rnd, flex: (t) => t * 0.8, order: (t) => t,
    color: (c, out) => mix(stemCol, leafB, c.r() * 0.25, out),
  })
  const color: ColorFn = (c, out) => {
    mix(leafC, leafA, smoothstep(0, 0.6, c.u), out)
    mix(out, leafB, smoothstep(0.5, 1, Math.abs(c.v)) * 0.5, out)
    if (c.side < 0) mix(out, leafB, 0.35, out)
    const j = 0.9 + 0.2 * c.r()
    out[0] *= j; out[1] *= j; out[2] *= j
  }
  const P = [0, 0, 0], Q = [0, 0, 0]
  for (let i = 0; i < 16; i++) {
    const t = 0.18 + 0.8 * (i / 15)
    stemCurve(t, P)
    stemCurve(Math.min(1, t + 0.01), Q)
    const ang = Math.atan2(Q[2] - P[2], Q[0] - P[0])
    const side = i % 2 === 0 ? 1 : -1
    const spec = petalDefaults({
      L: 0.34 - 0.1 * t, W: 0.17, peakU: 0.55, tipSharp: 0.6, baseW: 0.3, pitch0: 0.2, bend: -0.8, twist: 0.2, fold: 0.015, cup: 0.1,
      roll: 0, ruffle: 0, wave: 0, noise: 0.002, seed: seed + i,
    })
    const m = new Matrix4()
      .makeTranslation(P[0], P[1], P[2])
      .multiply(new Matrix4().makeRotationY(-ang + (side > 0 ? 0.1 : Math.PI - 0.1)))
      .multiply(new Matrix4().makeRotationZ(0.55))
    buf.m = m
    emitSurface(buf, { fn: petalSurface(spec), color, count: Math.round(520 * quality), rnd, size: 1.05, thick: 0.004, flex: () => 0.55, open: () => 0.15, orderBase: t * 0.8, orderScale: 0.2 })
    buf.m = null
  }
  void clamp
  return { name: 'Seasonal foliage', points: buf.finish(seed), lines: lb.finish(), radius: 0.4, height: 1.2 }
}
