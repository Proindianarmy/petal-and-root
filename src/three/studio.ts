import { Group, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three'
import { SPECIES } from './builders'
import { buildUnitStem } from './builders/foliage'
import { buildVessel } from './builders/vessel'
import { FlowerObject, makeHandle } from './object'
import type { GeomHandle } from './object'
import { makeShared } from './material'
import type { Species } from './types'
import type { Tier } from './support'

export interface StudioLabel {
  label: string
  text: string
  x: number
  y: number
  show: boolean
}

const UP = new Vector3(0, 1, 0)
const tick = () => new Promise<void>((r) => setTimeout(r, 0))

/**
 * A small second renderer for the "Find your bloom" explorer and the bouquet builder.
 * One flower, or a hand-built bouquet, on a transparent canvas. Drag to turn, wheel or
 * pinch to zoom, click for a ripple. Geometry is cached per species and colour.
 */
export class Studio {
  renderer: WebGLRenderer
  scene = new Scene()
  camera = new PerspectiveCamera(30, 1, 0.1, 100)
  shared = makeShared()
  root = new Group()
  onLabels?: (l: StudioLabel[]) => void
  onBusy?: (b: boolean) => void
  visible = false
  paused = false
  motion = 1
  stats = { points: 0 }

  private canvas: HTMLCanvasElement
  private cache = new Map<string, GeomHandle>()
  private objs: FlowerObject[] = []
  private stems: FlowerObject[] = []
  private raf = 0
  private last = 0
  private t = 0
  private yaw = 0
  private yawV = 0
  private zoom = 1
  private zoomT = 1
  private down = false
  private moved = 0
  private inside = false
  private px = 0
  private py = 0
  private mode: 'flower' | 'bouquet' = 'flower'
  private frameDist = 4
  private frameY = 0.3
  private hotspots: { label: string; text: string; at: Vector3 }[] = []
  private ripple = { t: 99, o: new Vector3() }
  private pointers = new Map<number, { x: number; y: number }>()
  private pinch = 0
  private quality: number
  private dpr: number
  private disposed = false
  private token = 0
  private unbind: () => void
  private hasDrawn = false

  constructor(canvas: HTMLCanvasElement, tier: Tier) {
    this.canvas = canvas
    this.quality = { ultra: 1, high: 1, medium: 0.7, low: 0.45 }[tier]
    this.dpr = { ultra: 2, high: 1.5, medium: 1.25, low: 1 }[tier]
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.scene.add(this.root)
    this.shared.uBreeze.value = 1
    this.resize()
    this.unbind = this.bind()
    this.loop()
  }

  private bind() {
    const c = this.canvas
    const rect = () => c.getBoundingClientRect()
    const move = (e: PointerEvent) => {
      const r = rect()
      this.px = e.clientX - r.left
      this.py = e.clientY - r.top
      this.inside = true
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()]
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (this.pinch) this.zoomT = Math.max(0.55, Math.min(1.5, this.zoomT * (this.pinch / d)))
        this.pinch = d
        return
      }
      if (this.down) {
        this.yawV += e.movementX * 0.004
        this.moved += Math.abs(e.movementX) + Math.abs(e.movementY)
      }
    }
    const down = (e: PointerEvent) => {
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      this.down = true
      this.moved = 0
      c.setPointerCapture?.(e.pointerId)
    }
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId)
      this.pinch = 0
      if (this.down && this.moved < 6 && this.pointers.size === 0) this.click()
      if (this.pointers.size === 0) this.down = false
    }
    const leave = () => (this.inside = false)
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.shiftKey && !(e.target as Element).closest('[data-zoomable]')) return
      e.preventDefault()
      this.zoomT = Math.max(0.55, Math.min(1.5, this.zoomT * (1 + Math.sign(e.deltaY) * 0.08)))
    }
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    c.addEventListener('pointerleave', leave)
    c.addEventListener('wheel', wheel, { passive: false })
    return () => {
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
      c.removeEventListener('pointerleave', leave)
      c.removeEventListener('wheel', wheel)
    }
  }

  private click() {
    this.ripple.t = 0
    // ripple from where the pointer is, in the plane through the flower
    const r = this.canvas.getBoundingClientRect()
    const v = new Vector3((this.px / r.width) * 2 - 1, -((this.py / r.height) * 2 - 1), 0.5).unproject(this.camera)
    const dir = v.sub(this.camera.position).normalize()
    const k = -this.camera.position.z / (dir.z || 1e-4)
    this.ripple.o.copy(this.camera.position).addScaledVector(dir, Math.max(1, k))
  }

  zoomBy(f: number) {
    this.zoomT = Math.max(0.55, Math.min(1.5, this.zoomT * f))
  }
  reset() {
    this.yaw = 0
    this.yawV = 0
    this.zoomT = 1
  }
  setVisible(v: boolean) {
    this.visible = v
  }

  resize() {
    const w = this.canvas.clientWidth || 600
    const h = this.canvas.clientHeight || 600
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.dpr))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private handle(sp: Species, variant: number, q: number): GeomHandle {
    const k = `${sp}:${variant}:${q}`
    let h = this.cache.get(k)
    if (!h) {
      h = makeHandle(SPECIES[sp].build(variant, q))
      this.cache.set(k, h)
    }
    return h
  }

  private clear() {
    this.objs.forEach((o) => o.dispose())
    this.stems.forEach((o) => o.dispose())
    this.objs = []
    this.stems = []
    this.root.clear()
    this.stats.points = 0
  }

  /** a single flower on its own */
  async showFlower(sp: Species, variant: number) {
    const my = ++this.token
    this.onBusy?.(true)
    await tick()
    if (this.disposed || my !== this.token) return
    const info = SPECIES[sp]
    const h = this.handle(sp, variant, this.quality)
    if (my !== this.token) return
    this.clear()
    this.mode = 'flower'
    // keep memory bounded: drop the oldest cached species once there are more than 8
    if (this.cache.size > 8) {
      for (const [k, v] of this.cache) {
        if (this.cache.size <= 8) break
        if (v === h || k.startsWith('stem:')) continue
        v.pointGeo.dispose(); v.lineGeo?.dispose(); this.cache.delete(k)
      }
    }
    const o = new FlowerObject(h, this.shared, { size: 0.0105 })
    o.set('uOpen', 0.3)
    this.objs.push(o)
    this.root.add(o.group)
    this.root.position.set(0, 0, 0)
    this.frameDist = info.frame.dist
    this.frameY = info.frame.y
    this.hotspots = info.hotspots.map((s) => ({ label: s.label, text: s.text, at: new Vector3(...s.at) }))
    this.stats.points = h.pointCount
    this.ripple.t = 99
    this.onBusy?.(false)
  }

  /** a hand-tied bouquet from counts of each stem type, up to ~26 stems */
  async showBouquet(counts: { sp: Species; variant: number; n: number }[], wrap?: { a: string; b: string }) {
    const my = ++this.token
    this.onBusy?.(true)
    await tick()
    if (this.disposed || my !== this.token) return
    this.clear()
    this.mode = 'bouquet'
    this.hotspots = []
    const heads: { sp: Species; variant: number }[] = []
    const foliage: { sp: Species; variant: number }[] = []
    counts.forEach((c) => {
      for (let i = 0; i < c.n; i++) (c.sp === 'foliage' ? foliage : heads).push({ sp: c.sp, variant: c.variant })
    })
    // interleave species so the dome mixes colours rather than banding
    const order: typeof heads = []
    const byKey = new Map<string, typeof heads>()
    heads.forEach((h) => byKey.set(h.sp + h.variant, [...(byKey.get(h.sp + h.variant) ?? []), h]))
    const lists = [...byKey.values()]
    while (lists.some((l) => l.length)) lists.forEach((l) => { const x = l.shift(); if (x) order.push(x) })

    const total = order.length + foliage.length
    const budget = 340000
    const base = new Vector3(0, -1.9, 0)
    const stemH = makeHandle(buildUnitStem(1, 3, 1400))
    this.cache.set('stem:' + Math.random(), stemH)
    const sizeFor: Partial<Record<Species, number>> = { rose: 0.42, lily: 0.6, tulip: 0.34, peony: 0.5, foliage: 0.5 }
    const place = (sp: Species, variant: number, pos: Vector3, dir: Vector3, scale: number, withStem: boolean, bias: number) => {
      const h = this.handle(sp, variant, this.quality * 0.7)
      const o = new FlowerObject(h, this.shared, { size: 0.0105 })
      o.set('uOpen', 0.2 + 0.2 * bias)
      o.setQuality(Math.min(1, budget / Math.max(1, total) / h.pointCount))
      const g = new Group()
      g.position.copy(pos)
      g.quaternion.setFromUnitVectors(UP, dir.clone().normalize())
      const s = (sizeFor[sp] ?? 0.5) * scale
      g.scale.setScalar(s / Math.max(0.5, h.radius) * 1.0)
      g.add(o.group)
      this.root.add(g)
      this.objs.push(o)
      this.stats.points += Math.floor(h.pointCount * o.quality)
      if (withStem) {
        const st = new FlowerObject(stemH, this.shared, { size: 0.0095 })
        const v = base.clone().sub(pos)
        const sg = new Group()
        sg.position.copy(pos)
        sg.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), v.clone().normalize())
        sg.scale.set(0.55, v.length(), 0.55)
        sg.add(st.group)
        this.root.add(sg)
        this.stems.push(st)
      }
    }
    // hand-tied paper wrap: a cone gathered at the stems, so it reads as an arrangement, not a pile
    if (wrap && total > 0) {
      const wk = `wrap:${wrap.a}:${wrap.b}`
      let wh = this.cache.get(wk)
      if (!wh) {
        wh = makeHandle(buildVessel({ h: 1.95, r0: 0.07, r1: 0.9, a: wrap.a, b: wrap.b, rimTone: wrap.b, open: true, paper: true, wall: 0.03, seed: 5, count: 150000 }, this.quality))
        this.cache.set(wk, wh)
      }
      const wo = new FlowerObject(wh, this.shared, { size: 0.0105 })
      const wg = new Group()
      wg.position.set(0, -1.9, 0)
      wg.add(wo.group)
      this.root.add(wg)
      this.objs.push(wo)
      this.stats.points += Math.floor(wh.pointCount * wo.quality)
    }
    // foliage fans out behind and below the flowers
    foliage.forEach((f, i) => {
      const a = (i / Math.max(1, foliage.length)) * Math.PI * 2 + 0.6
      const pos = new Vector3(Math.cos(a) * 0.6, 0.05 + 0.15 * Math.sin(i * 2.1), Math.sin(a) * 0.6)
      place(f.sp, f.variant, pos, new Vector3(Math.cos(a) * 0.9, 0.7, Math.sin(a) * 0.9), 1.0, true, 0)
    })
    // flowers in a rounded dome, centre highest
    const GA = 2.399963
    order.forEach((f, i) => {
      const r = 0.34 * Math.sqrt(i + 0.6) * (total > 14 ? 0.85 : 1)
      const a = i * GA
      const pos = new Vector3(Math.cos(a) * r, 0.9 - r * r * 0.34 + 0.06 * Math.sin(i * 5), Math.sin(a) * r)
      const dir = new Vector3(pos.x * 0.55, 1, pos.z * 0.55)
      place(f.sp, f.variant, pos, dir, 1, true, 1 - r / 1.6)
    })
    this.frameDist = 7.0 + Math.max(0, total - 10) * 0.09
    this.frameY = -0.15
    this.root.position.set(0, 0, 0)
    this.onBusy?.(false)
  }

  private loop = () => {
    if (this.disposed) return
    this.raf = requestAnimationFrame(this.loop)
    const now = performance.now()
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    if (!this.visible || document.hidden) return
    if (!this.paused) this.t += dt * this.motion
    this.frame(dt)
  }

  private frame(dt: number) {
    const sh = this.shared
    sh.uTime.value = this.t
    sh.uBreeze.value = this.motion
    this.yaw += this.yawV
    this.yawV *= 0.92
    if (!this.down && !this.paused && this.motion > 0) this.yaw += dt * 0.12 * (this.mode === 'bouquet' ? 1 : 0.6) * this.motion
    this.zoom += (this.zoomT - this.zoom) * 0.14
    const w = this.canvas.clientWidth || 600
    const h = this.canvas.clientHeight || 600
    const aspect = w / h
    const dist = this.frameDist * this.zoom * (aspect < 0.9 ? 1 + (0.9 - aspect) * 0.9 : 1)
    const cam = this.camera
    cam.position.set(0, this.frameY + dist * 0.34, dist)
    cam.lookAt(0, this.frameY, 0)
    cam.updateMatrixWorld()
    this.root.rotation.y = this.yaw
    this.root.updateMatrixWorld(true)
    sh.uPointScale.value = (h * this.renderer.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360))
    sh.uFocus.value = dist
    sh.uPointerOn.value = this.inside && !this.down ? 1 : 0
    // pointer in the plane through the flower
    const r = this.canvas.getBoundingClientRect()
    const nx = ((this.px / (r.width || 1)) * 2 - 1), ny = -((this.py / (r.height || 1)) * 2 - 1)
    const v = new Vector3(nx, ny, 0.5).unproject(cam)
    const dir = v.sub(cam.position).normalize()
    const k = -cam.position.z / (dir.z || 1e-4)
    sh.uPointerW.value.copy(cam.position).addScaledVector(dir, k)
    if (this.ripple.t < 90) this.ripple.t += dt * 0.8
    const set = (o: FlowerObject) => {
      o.set('uRippleT', this.ripple.t)
      o.set('uRippleA', 1)
      o.pointMat.uniforms.uRippleO.value.copy(this.ripple.o)
      if (o.lineMat) o.lineMat.uniforms.uRippleO.value.copy(this.ripple.o)
    }
    this.objs.forEach(set)
    this.stems.forEach(set)

    // labels
    if (this.onLabels && this.mode === 'flower') {
      const out: StudioLabel[] = this.hotspots.map((hs) => {
        const p = hs.at.clone().applyMatrix4(this.root.matrixWorld)
        const cd = cam.position.distanceTo(p)
        const pr = p.clone().project(cam)
        // hide labels that face away from the camera
        const nrm = p.clone().sub(this.root.position)
        const front = nrm.z > -0.3 || true
        return { label: hs.label, text: hs.text, x: (pr.x * 0.5 + 0.5) * w, y: (-pr.y * 0.5 + 0.5) * h, show: front && cd > 0 && pr.z < 1 }
      })
      this.onLabels(out)
    }
    this.renderer.render(this.scene, cam)
    this.hasDrawn = true
  }

  get drawn() {
    return this.hasDrawn
  }
  quaternionDebug() {
    return new Quaternion()
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.unbind()
    this.clear()
    this.cache.forEach((h) => {
      h.pointGeo.dispose()
      h.lineGeo?.dispose()
    })
    this.cache.clear()
    this.renderer.dispose()
  }
}
