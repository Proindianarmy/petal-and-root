import { Matrix4 } from 'three'

/* ------------------------------------------------------------------ */
/* Math + colour helpers                                               */
/* ------------------------------------------------------------------ */

export type RGB = [number, number, number]

export function mulberry32(seed: number) {
  let a = seed | 0
  return function () {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const frac = (x: number) => x - Math.floor(x)

export function hex(h: string): RGB {
  const n = parseInt(h.replace('#', ''), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function mix(a: RGB, b: RGB, t: number, out: RGB = [0, 0, 0]): RGB {
  out[0] = a[0] + (b[0] - a[0]) * t
  out[1] = a[1] + (b[1] - a[1]) * t
  out[2] = a[2] + (b[2] - a[2]) * t
  return out
}

/** cheap smooth value noise on 2D, deterministic */
export function vnoise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const h = (i: number, j: number) => frac(Math.sin((i + s * 17.1) * 127.1 + (j - s * 3.7) * 311.7) * 43758.5453)
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v)
}

/* ------------------------------------------------------------------ */
/* Typed buffers                                                       */
/* ------------------------------------------------------------------ */

export interface PointData {
  count: number
  pos: Float32Array
  nor: Float32Array
  col: Float32Array
  a: Float32Array // seed, size, flex, order
  b: Float32Array // open weight, side
}

export interface LineData {
  count: number // vertices
  pos: Float32Array
  col: Float32Array // rgba
  a: Float32Array
  b: Float32Array
}

export class PointBuffer {
  n = 0
  cap: number
  pos: Float32Array
  nor: Float32Array
  col: Float32Array
  a: Float32Array
  b: Float32Array
  m: Matrix4 | null = null
  constructor(cap = 1024) {
    this.cap = cap
    this.pos = new Float32Array(cap * 3)
    this.nor = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 3)
    this.a = new Float32Array(cap * 4)
    this.b = new Float32Array(cap * 2)
  }
  private grow() {
    const cap = this.cap * 2
    const g = <T extends Float32Array>(arr: T, k: number) => {
      const n = new Float32Array(cap * k)
      n.set(arr)
      return n as T
    }
    this.pos = g(this.pos, 3)
    this.nor = g(this.nor, 3)
    this.col = g(this.col, 3)
    this.a = g(this.a, 4)
    this.b = g(this.b, 2)
    this.cap = cap
  }
  push(
    x: number, y: number, z: number, nx: number, ny: number, nz: number,
    r: number, g: number, b: number,
    seed: number, size: number, flex: number, order: number, open: number, side: number,
  ) {
    if (this.n >= this.cap) this.grow()
    const m = this.m
    if (m) {
      const e = m.elements
      size *= Math.hypot(e[0], e[1], e[2])
      const X = e[0] * x + e[4] * y + e[8] * z + e[12]
      const Y = e[1] * x + e[5] * y + e[9] * z + e[13]
      const Z = e[2] * x + e[6] * y + e[10] * z + e[14]
      let NX = e[0] * nx + e[4] * ny + e[8] * nz
      let NY = e[1] * nx + e[5] * ny + e[9] * nz
      let NZ = e[2] * nx + e[6] * ny + e[10] * nz
      const l = Math.hypot(NX, NY, NZ) || 1
      NX /= l; NY /= l; NZ /= l
      x = X; y = Y; z = Z; nx = NX; ny = NY; nz = NZ
    }
    const i = this.n++
    const i3 = i * 3
    this.pos[i3] = x; this.pos[i3 + 1] = y; this.pos[i3 + 2] = z
    this.nor[i3] = nx; this.nor[i3 + 1] = ny; this.nor[i3 + 2] = nz
    this.col[i3] = r; this.col[i3 + 1] = g; this.col[i3 + 2] = b
    const i4 = i * 4
    this.a[i4] = seed; this.a[i4 + 1] = size; this.a[i4 + 2] = flex; this.a[i4 + 3] = order
    const i2 = i * 2
    this.b[i2] = open; this.b[i2 + 1] = side
  }
  /** copy another buffer in, optionally transformed */
  append(o: PointBuffer, m?: Matrix4) {
    const e = m?.elements
    for (let i = 0; i < o.n; i++) {
      const i3 = i * 3, i4 = i * 4, i2 = i * 2
      this.m = m ?? null
      this.push(
        o.pos[i3], o.pos[i3 + 1], o.pos[i3 + 2], o.nor[i3], o.nor[i3 + 1], o.nor[i3 + 2],
        o.col[i3], o.col[i3 + 1], o.col[i3 + 2],
        o.a[i4], o.a[i4 + 1], o.a[i4 + 2], o.a[i4 + 3], o.b[i2], o.b[i2 + 1],
      )
    }
    this.m = null
    void e
  }
  /** shuffle (so draw-range thinning stays uniform) and trim */
  finish(shuffleSeed = 1): PointData {
    const n = this.n
    const idx = new Uint32Array(n)
    for (let i = 0; i < n; i++) idx[i] = i
    const r = mulberry32(shuffleSeed)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      const t = idx[i]; idx[i] = idx[j]; idx[j] = t
    }
    const out: PointData = {
      count: n,
      pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), col: new Float32Array(n * 3),
      a: new Float32Array(n * 4), b: new Float32Array(n * 2),
    }
    for (let i = 0; i < n; i++) {
      const s = idx[i]
      out.pos[i * 3] = this.pos[s * 3]; out.pos[i * 3 + 1] = this.pos[s * 3 + 1]; out.pos[i * 3 + 2] = this.pos[s * 3 + 2]
      out.nor[i * 3] = this.nor[s * 3]; out.nor[i * 3 + 1] = this.nor[s * 3 + 1]; out.nor[i * 3 + 2] = this.nor[s * 3 + 2]
      out.col[i * 3] = this.col[s * 3]; out.col[i * 3 + 1] = this.col[s * 3 + 1]; out.col[i * 3 + 2] = this.col[s * 3 + 2]
      out.a[i * 4] = this.a[s * 4]; out.a[i * 4 + 1] = this.a[s * 4 + 1]; out.a[i * 4 + 2] = this.a[s * 4 + 2]; out.a[i * 4 + 3] = this.a[s * 4 + 3]
      out.b[i * 2] = this.b[s * 2]; out.b[i * 2 + 1] = this.b[s * 2 + 1]
    }
    return out
  }
}

export class LineBuffer {
  n = 0
  cap: number
  pos: Float32Array
  col: Float32Array
  a: Float32Array
  b: Float32Array
  m: Matrix4 | null = null
  constructor(cap = 1024) {
    this.cap = cap
    this.pos = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 4)
    this.a = new Float32Array(cap * 4)
    this.b = new Float32Array(cap * 2)
  }
  private grow() {
    const cap = this.cap * 2
    const g = (arr: Float32Array, k: number) => {
      const n = new Float32Array(cap * k)
      n.set(arr)
      return n
    }
    this.pos = g(this.pos, 3); this.col = g(this.col, 4); this.a = g(this.a, 4); this.b = g(this.b, 2)
    this.cap = cap
  }
  private v(x: number, y: number, z: number, c: number[], seed: number, flex: number, order: number, open: number) {
    if (this.n >= this.cap) this.grow()
    const m = this.m
    if (m) {
      const e = m.elements
      const X = e[0] * x + e[4] * y + e[8] * z + e[12]
      const Y = e[1] * x + e[5] * y + e[9] * z + e[13]
      const Z = e[2] * x + e[6] * y + e[10] * z + e[14]
      x = X; y = Y; z = Z
    }
    const i = this.n++
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z
    this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = c[3]
    this.a[i * 4] = seed; this.a[i * 4 + 1] = 1; this.a[i * 4 + 2] = flex; this.a[i * 4 + 3] = order
    this.b[i * 2] = open; this.b[i * 2 + 1] = 0
  }
  seg(
    p: number[], q: number[], c1: number[], c2: number[],
    seed: number, flex1: number, flex2: number, order: number, open1: number, open2: number,
  ) {
    this.v(p[0], p[1], p[2], c1, seed, flex1, order, open1)
    this.v(q[0], q[1], q[2], c2, seed, flex2, order, open2)
  }
  finish(): LineData {
    const n = this.n
    return {
      count: n, pos: this.pos.slice(0, n * 3), col: this.col.slice(0, n * 4),
      a: this.a.slice(0, n * 4), b: this.b.slice(0, n * 2),
    }
  }
}

/* ------------------------------------------------------------------ */
/* Surface sampling                                                    */
/* ------------------------------------------------------------------ */

export type SurfaceFn = (u: number, v: number, o: number[]) => void

export interface SampleCtx {
  u: number
  v: number
  side: number
  x: number; y: number; z: number
  nx: number; ny: number; nz: number
  r: () => number
}
export type ColorFn = (c: SampleCtx, out: RGB) => void

export interface EmitOpts {
  fn: SurfaceFn
  color: ColorFn
  count: number
  rnd: () => number
  size?: number
  sizeVar?: number
  frontFrac?: number
  thick?: number
  flex?: (u: number, v: number) => number
  open?: (u: number, v: number) => number
  orderBase?: number
  orderScale?: number
  uDomain?: [number, number]
  vDomain?: [number, number]
  flip?: boolean
  lines?: { buf: LineBuffer; filaments?: number; links?: number; linkAlpha?: number; filAlpha?: number; filLen?: number }
}

const A1 = 0.7548776662466927
const A2 = 0.5698402909980532

export function emitSurface(buf: PointBuffer, o: EmitOpts) {
  const { fn, color, rnd } = o
  const [u0, u1] = o.uDomain ?? [0, 1]
  const [v0, v1] = o.vDomain ?? [-1, 1]
  const size = o.size ?? 1
  const sizeVar = o.sizeVar ?? 0.35
  const frontFrac = o.frontFrac ?? 0.74
  const thick = o.thick ?? 0.006
  const flex = o.flex ?? ((u: number) => u)
  const openW = o.open ?? ((u: number) => u)
  const oB = o.orderBase ?? 0
  const oS = o.orderScale ?? 1
  const flip = o.flip ? -1 : 1

  const P = [0, 0, 0], Q = [0, 0, 0], R = [0, 0, 0]

  // area-aware CDF over u
  const S = 64
  const cdf = new Float64Array(S + 1)
  const prev = [0, 0, 0], cur = [0, 0, 0], lo = [0, 0, 0], hi = [0, 0, 0]
  fn(u0, (v0 + v1) / 2, prev)
  for (let i = 1; i <= S; i++) {
    const u = lerp(u0, u1, i / S)
    fn(u, (v0 + v1) / 2, cur)
    fn(u, v0, lo)
    fn(u, v1, hi)
    const chord = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 1e-4
    const speed = Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]) + 1e-5
    cdf[i] = cdf[i - 1] + chord * speed
    prev[0] = cur[0]; prev[1] = cur[1]; prev[2] = cur[2]
  }
  const tot = cdf[S] || 1
  for (let i = 0; i <= S; i++) cdf[i] /= tot
  const invCdf = (x: number) => {
    let lo2 = 0, hi2 = S
    while (hi2 - lo2 > 1) {
      const mid = (lo2 + hi2) >> 1
      if (cdf[mid] < x) lo2 = mid
      else hi2 = mid
    }
    const span = cdf[hi2] - cdf[lo2] || 1e-9
    return lerp(u0, u1, (lo2 + (x - cdf[lo2]) / span) / S)
  }

  const eu = 0.0025 * (u1 - u0), ev = 0.004 * (v1 - v0)
  const normalAt = (u: number, v: number, n: number[]) => {
    const ua = Math.max(u0, u - eu), ub = Math.min(u1, u + eu)
    const va = Math.max(v0, v - ev), vb = Math.min(v1, v + ev)
    fn(ub, v, P); fn(ua, v, Q)
    const dux = P[0] - Q[0], duy = P[1] - Q[1], duz = P[2] - Q[2]
    fn(u, vb, P); fn(u, va, R)
    const dvx = P[0] - R[0], dvy = P[1] - R[1], dvz = P[2] - R[2]
    // cross(dV, dU)
    let nx = dvy * duz - dvz * duy
    let ny = dvz * dux - dvx * duz
    let nz = dvx * duy - dvy * dux
    const l = Math.hypot(nx, ny, nz) || 1
    nx = (nx / l) * flip; ny = (ny / l) * flip; nz = (nz / l) * flip
    n[0] = nx; n[1] = ny; n[2] = nz
  }

  const o1 = rnd(), o2 = rnd()
  const pos = [0, 0, 0], nrm = [0, 0, 0]
  const col: RGB = [0, 0, 0]
  const ctx: SampleCtx = { u: 0, v: 0, side: 1, x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, r: rnd }

  for (let i = 0; i < o.count; i++) {
    let u = invCdf(frac(o1 + i * A1))
    let v = lerp(v0, v1, frac(o2 + i * A2))
    u = clamp(u + (rnd() - 0.5) * 0.0025 * (u1 - u0), u0, u1)
    v = clamp(v + (rnd() - 0.5) * 0.006 * (v1 - v0), v0, v1)
    fn(u, v, pos)
    normalAt(u, v, nrm)
    const side = rnd() < frontFrac ? 1 : -1
    const t = thick * (0.3 + 0.7 * rnd()) * side
    ctx.u = u; ctx.v = v; ctx.side = side
    ctx.x = pos[0]; ctx.y = pos[1]; ctx.z = pos[2]
    ctx.nx = nrm[0]; ctx.ny = nrm[1]; ctx.nz = nrm[2]
    color(ctx, col)
    const seed = rnd()
    buf.push(
      pos[0] + nrm[0] * t, pos[1] + nrm[1] * t, pos[2] + nrm[2] * t,
      nrm[0], nrm[1], nrm[2],
      col[0], col[1], col[2],
      seed, size * (1 - sizeVar * 0.5 + sizeVar * rnd()), flex(u, v), oB + oS * (0.55 * u + 0.45 * rnd()), openW(u, v), side,
    )
  }

  const L = o.lines
  if (L) {
    const lb = L.buf
    const filAlpha = L.filAlpha ?? 0.42
    const linkAlpha = L.linkAlpha ?? 0.2
    const filLen = L.filLen ?? 0.1
    const pA = [0, 0, 0], pB = [0, 0, 0], pC = [0, 0, 0], pD = [0, 0, 0]
    const c1: number[] = [0, 0, 0, 0], c2: number[] = [0, 0, 0, 0]
    // filaments: fine strands leaving the edge
    for (let i = 0; i < (L.filaments ?? 0); i++) {
      const u = lerp(u0, u1, 0.12 + 0.88 * Math.pow(rnd(), 0.7))
      const vs = rnd() < 0.5 ? 1 : -1
      const v = lerp((v0 + v1) / 2, vs > 0 ? v1 : v0, 0.9 + 0.1 * rnd())
      fn(u, v, pA)
      normalAt(u, v, nrm)
      fn(u, vs > 0 ? v1 : v0, pB)
      fn(u, (v0 + v1) / 2, pC)
      let dx = pB[0] - pC[0], dy = pB[1] - pC[1], dz = pB[2] - pC[2]
      const dl = Math.hypot(dx, dy, dz) || 1
      dx /= dl; dy /= dl; dz /= dl
      const len = filLen * (0.5 + rnd())
      const seed = rnd()
      ctx.u = u; ctx.v = v; ctx.side = 1
      ctx.x = pA[0]; ctx.y = pA[1]; ctx.z = pA[2]
      ctx.nx = nrm[0]; ctx.ny = nrm[1]; ctx.nz = nrm[2]
      color(ctx, col)
      const bendX = (rnd() - 0.5) * 0.6, bendY = (rnd() - 0.5) * 0.6
      let px = pA[0], py = pA[1], pz = pA[2]
      for (let s = 0; s < 3; s++) {
        const k = (s + 1) / 3
        const qx = pA[0] + (dx + bendX * k) * len * k + nrm[0] * len * 0.35 * k * k
        const qy = pA[1] + (dy + bendY * k) * len * k + nrm[1] * len * 0.35 * k * k
        const qz = pA[2] + (dz + bendX * k * 0.5) * len * k + nrm[2] * len * 0.35 * k * k
        const a1 = filAlpha * (1 - s / 3), a2 = filAlpha * (1 - (s + 1) / 3)
        const bright = 0.55 + 0.45 * k
        c1[0] = col[0] * 1.05; c1[1] = col[1] * 1.05; c1[2] = col[2] * 1.05; c1[3] = a1
        c2[0] = lerp(col[0], 1, bright * 0.35); c2[1] = lerp(col[1], 1, bright * 0.35); c2[2] = lerp(col[2], 1, bright * 0.35); c2[3] = a2
        lb.seg([px, py, pz], [qx, qy, qz], c1, c2, seed, flex(u, v), flex(u, v) + 0.1, 0.5 + 0.5 * u, openW(u, v), openW(u, v))
        px = qx; py = qy; pz = qz
      }
    }
    // links: delicate connecting lines between nearby surface points
    for (let i = 0; i < (L.links ?? 0); i++) {
      const u = lerp(u0, u1, 0.05 + 0.9 * rnd())
      const v = lerp(v0, v1, 0.05 + 0.9 * rnd())
      const du = (rnd() - 0.5) * 0.18 * (u1 - u0)
      const dv = (rnd() - 0.5) * 0.4 * (v1 - v0)
      const u2 = clamp(u + du, u0, u1), v2 = clamp(v + dv, v0, v1)
      fn(u, v, pA); fn(u2, v2, pB)
      const d = Math.hypot(pA[0] - pB[0], pA[1] - pB[1], pA[2] - pB[2])
      if (d > 0.2 || d < 0.015) continue
      const seed = rnd()
      ctx.u = u; ctx.v = v; ctx.side = 1
      normalAt(u, v, nrm)
      ctx.x = pA[0]; ctx.y = pA[1]; ctx.z = pA[2]; ctx.nx = nrm[0]; ctx.ny = nrm[1]; ctx.nz = nrm[2]
      color(ctx, col)
      c1[0] = col[0]; c1[1] = col[1]; c1[2] = col[2]; c1[3] = linkAlpha
      ctx.u = u2; ctx.v = v2; ctx.x = pB[0]; ctx.y = pB[1]; ctx.z = pB[2]
      color(ctx, col)
      c2[0] = col[0]; c2[1] = col[1]; c2[2] = col[2]; c2[3] = linkAlpha
      const lift = 0.004
      lb.seg(
        [pA[0] + nrm[0] * lift, pA[1] + nrm[1] * lift, pA[2] + nrm[2] * lift],
        [pB[0] + nrm[0] * lift, pB[1] + nrm[1] * lift, pB[2] + nrm[2] * lift],
        c1, c2, seed, flex(u, v), flex(u2, v2), 0.5 + 0.5 * u, openW(u, v), openW(u2, v2),
      )
    }
    void pC; void pD
  }
}

/* ------------------------------------------------------------------ */
/* Tubes (stems, filaments)                                            */
/* ------------------------------------------------------------------ */

export type CurveFn = (t: number, o: number[]) => void
export interface TubeColorCtx { t: number; th: number; r: () => number; side: number }

export interface TubeOpts {
  curve: CurveFn
  radius: (t: number) => number
  color: (c: TubeColorCtx, out: RGB) => void
  count: number
  rnd: () => number
  size?: number
  flex?: (t: number) => number
  open?: (t: number) => number
  order?: (t: number) => number
  tRange?: [number, number]
  ring?: number // 0..1 how much radius jitter inward
}

export function emitTube(buf: PointBuffer, o: TubeOpts) {
  const { curve, radius, color, rnd } = o
  const [t0, t1] = o.tRange ?? [0, 1]
  const size = o.size ?? 1
  const flex = o.flex ?? ((t: number) => t * t)
  const open = o.open ?? (() => 0)
  const order = o.order ?? ((t: number) => t)
  const P = [0, 0, 0], Q = [0, 0, 0]
  const col: RGB = [0, 0, 0]
  const o1 = rnd(), o2 = rnd()
  for (let i = 0; i < o.count; i++) {
    const t = clamp(lerp(t0, t1, frac(o1 + i * A1)) + (rnd() - 0.5) * 0.002, 0, 1)
    const th = frac(o2 + i * A2) * Math.PI * 2
    curve(t, P)
    curve(Math.min(1, t + 0.003), Q)
    let tx = Q[0] - P[0], ty = Q[1] - P[1], tz = Q[2] - P[2]
    if (t > 0.997) {
      curve(t - 0.003, Q)
      tx = P[0] - Q[0]; ty = P[1] - Q[1]; tz = P[2] - Q[2]
    }
    const tl = Math.hypot(tx, ty, tz) || 1
    tx /= tl; ty /= tl; tz /= tl
    let rx = 1, ry = 0, rz = 0
    if (Math.abs(tx) > 0.85) { rx = 0; rz = 1 }
    // n0 = normalize(cross(T, ref))
    let n0x = ty * rz - tz * ry, n0y = tz * rx - tx * rz, n0z = tx * ry - ty * rx
    const nl = Math.hypot(n0x, n0y, n0z) || 1
    n0x /= nl; n0y /= nl; n0z /= nl
    const bx = ty * n0z - tz * n0y, by = tz * n0x - tx * n0z, bz = tx * n0y - ty * n0x
    const c = Math.cos(th), s = Math.sin(th)
    const nx = n0x * c + bx * s, ny = n0y * c + by * s, nz = n0z * c + bz * s
    const rad = radius(t) * (0.92 + 0.16 * rnd())
    color({ t, th, r: rnd, side: 1 }, col)
    buf.push(
      P[0] + nx * rad, P[1] + ny * rad, P[2] + nz * rad, nx, ny, nz,
      col[0], col[1], col[2], rnd(), size * (0.7 + 0.6 * rnd()), flex(t), order(t) * 0.9 + 0.1 * rnd(), open(t), 0,
    )
  }
}

/** quadratic/cubic bezier helpers */
export function bezier3(p0: number[], p1: number[], p2: number[], p3: number[]): CurveFn {
  return (t, o) => {
    const k = 1 - t
    const a = k * k * k, b = 3 * k * k * t, c = 3 * k * t * t, d = t * t * t
    o[0] = a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0]
    o[1] = a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]
    o[2] = a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2]
  }
}
