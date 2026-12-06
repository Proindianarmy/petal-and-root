import type { ColorFn, RGB } from '../core'
import { PointBuffer, clamp, emitSurface, hex, mix, mulberry32, smoothstep, vnoise } from '../core'

const jit = (out: RGB, r: () => number, a = 0.1) => {
  const j = 1 - a / 2 + a * r()
  out[0] = clamp(out[0] * j); out[1] = clamp(out[1] * j); out[2] = clamp(out[2] * j)
}
import type { FlowerGeom } from '../types'

export interface VesselOpts {
  h: number // height
  r0: number // bottom radius
  r1: number // rim radius
  belly?: number // extra radius mid-height
  bellyAt?: number
  neck?: number // 0..1 how much the top tapers in
  wall?: number // wall thickness for the inner surface
  a: string // main colour
  b: string // second colour (gradient / glaze pooling)
  rimTone?: string
  speckle?: number
  ribs?: number // vertical fluting count
  ribDepth?: number
  count?: number
  open?: boolean // draw inner surface
  paper?: boolean // paper wrap: pleats, fibres
  seed?: number
  floor?: boolean
}

/** lathe vessel with origin at the centre of its base, +Y up */
export function buildVessel(o: VesselOpts, quality = 1): FlowerGeom {
  const rnd = mulberry32((o.seed ?? 4) * 7919)
  const buf = new PointBuffer(Math.round((o.count ?? 330000) * quality) + 4000)
  const A = hex(o.a), B = hex(o.b), rimC = hex(o.rimTone ?? o.b)
  const belly = o.belly ?? 0, bAt = o.bellyAt ?? 0.45, neck = o.neck ?? 0, wall = o.wall ?? 0.035
  const prof = (u: number) => {
    let r = o.r0 + (o.r1 - o.r0) * u
    r += belly * Math.exp(-Math.pow((u - bAt) / 0.28, 2))
    r *= 1 - neck * smoothstep(0.7, 1, u) * 0.4
    return r
  }
  const outer = (u: number, v: number, p: number[]) => {
    const a = v * Math.PI
    let r = prof(u)
    if (o.ribs) r += (o.ribDepth ?? 0.012) * Math.sin(a * o.ribs)
    if (o.paper) r += 0.03 * Math.sin(a * 7 + u * 3) * (0.4 + u) + 0.012 * Math.sin(a * 17 + u * 5)
    const lip = smoothstep(0.94, 1, u) * (1 - smoothstep(0.995, 1, u))
    r += wall * 0.7 * lip
    p[0] = Math.cos(a) * r
    p[1] = u * o.h
    p[2] = Math.sin(a) * r
  }
  const inner = (u: number, v: number, p: number[]) => {
    const a = v * Math.PI
    const r = Math.max(0.01, prof(u) - wall)
    p[0] = Math.cos(a) * r
    p[1] = u * o.h
    p[2] = Math.sin(a) * r
  }
  const col: ColorFn = (c, out) => {
    const gloss = smoothstep(0.1, 0.9, c.u)
    mix(A, B, gloss * 0.8 + 0.2 * vnoise(c.u * 6, c.v * 3, 2), out)
    if (o.paper) {
      const f = vnoise(c.u * 40, c.v * 90, 9)
      out[0] *= 0.9 + 0.12 * f; out[1] *= 0.9 + 0.12 * f; out[2] *= 0.9 + 0.12 * f
      const pleat = 0.5 + 0.5 * Math.sin(c.v * Math.PI * 7)
      out[0] *= 0.86 + 0.14 * pleat; out[1] *= 0.86 + 0.14 * pleat; out[2] *= 0.86 + 0.14 * pleat
    }
    const rim = smoothstep(0.93, 1, c.u)
    mix(out, rimC, rim * 0.6, out)
    if (o.speckle) {
      const s = vnoise(c.u * 90, c.v * 50, 5)
      if (s > 0.9) { out[0] *= 1 - o.speckle; out[1] *= 1 - o.speckle; out[2] *= 1 - o.speckle }
    }
    const ao = 0.55 + 0.45 * smoothstep(0, 0.2, c.u)
    out[0] *= ao; out[1] *= ao; out[2] *= ao
    jit(out, c.r, 0.07)
  }
  const n = Math.round((o.count ?? 330000) * quality)
  emitSurface(buf, { fn: outer, color: col, count: Math.round(n * (o.open ? 0.62 : 0.85)), rnd, size: 1.9, thick: 0.003, flex: () => 0, open: () => 0, vDomain: [-1, 1], frontFrac: 0.62, orderScale: 0.3, flip: true })
  if (o.open) {
    const icol: ColorFn = (c, out) => {
      mix(A, hex('#050504'), 0.55 + 0.4 * (1 - c.u), out)
      jit(out, c.r, 0.06)
    }
    emitSurface(buf, { fn: inner, color: icol, count: Math.round(n * 0.3), rnd, size: 1.7, thick: 0.003, flex: () => 0, open: () => 0, vDomain: [-1, 1], frontFrac: 0.62, orderScale: 0.3 })
  }
  if (o.floor) {
    const fl: ColorFn = (c, out) => { mix(A, B, 0.3, out); jit(out, c.r, 0.06) }
    emitSurface(buf, {
      fn: (u, v, p) => { const a = v * Math.PI; const r = o.r0 * Math.sqrt(u); p[0] = Math.cos(a) * r; p[1] = 0; p[2] = Math.sin(a) * r },
      color: fl, count: Math.round(n * 0.08), rnd, size: 1.1, thick: 0.002, flex: () => 0, open: () => 0, vDomain: [-1, 1], orderScale: 0.3, flip: true,
    })
  }
  return { name: 'Vessel', points: buf.finish(o.seed ?? 4), radius: Math.max(o.r0, o.r1), height: o.h }
}
