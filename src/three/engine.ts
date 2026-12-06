import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Group, Matrix4, PerspectiveCamera, Points, PointsMaterial, Quaternion,
  Scene, ShaderMaterial, Vector3, WebGLRenderer,
} from 'three'
import { SPECIES } from './builders'
import { buildUnitStem } from './builders/foliage'
import { mulberry32 } from './core'
import type { Hero, HeroPart } from './hero'
import { buildHero } from './hero'
import { FlowerObject, makeHandle } from './object'
import type { GeomHandle } from './object'
import { makeShared } from './material'
import type { Species } from './types'

/** Scroll-driven state. GSAP writes into this object, the engine reads it every frame. */
export const S = {
  cam: { x: 0, y: 0.25, z: 11.5, lx: 0, ly: -0.15, lz: 0, fov: 34 },
  reveal: 0, // hero appearance 0..1
  open: 0.25, // petal opening
  garden: 0, // garden presence 0..1
  compose: 0, // garden -> bouquet 0..1
  exposure: 1,
  heroYaw: 0,
  heroScale: 1,
  heroX: 0,
  heroY: 0,
}

import type { Tier } from './support'
export type { Tier } from './support'
export { detectTier, webglAvailable } from './support'

export interface TierInfo {
  tier: Tier
  quality: number
  dpr: number
  pollen: number
  garden: number
}

const TIERS: Record<Tier, TierInfo> = {
  ultra: { tier: 'ultra', quality: 1, dpr: 2, pollen: 900, garden: 1 },
  high: { tier: 'high', quality: 1, dpr: 1.5, pollen: 700, garden: 1 },
  medium: { tier: 'medium', quality: 0.6, dpr: 1.25, pollen: 400, garden: 0.7 },
  low: { tier: 'low', quality: 0.36, dpr: 1, pollen: 200, garden: 0.45 },
}

interface GardenItem {
  id: string
  species: Species
  obj: FlowerObject
  stem?: FlowerObject
  group: Group
  posA: Vector3
  posB: Vector3
  qA: Quaternion
  qB: Quaternion
  scaleA: number
  scaleB: number
  delay: number
  sway: number
}

export interface HoverInfo {
  label: string
  blurb: string
  x: number
  y: number
}

const UP = new Vector3(0, 1, 0)

export class Engine {
  renderer: WebGLRenderer
  scene = new Scene()
  camera = new PerspectiveCamera(34, 1, 0.1, 200)
  shared = makeShared()
  hero?: Hero
  heroGroup = new Group()
  gardenGroup = new Group()
  items: GardenItem[] = []
  handles: GeomHandle[] = []
  pollen?: Points
  tier: TierInfo
  paused = false
  visible = true
  motion = 1
  ready = false
  gardenBuilt = false
  gardenBuilding = false
  onHover?: (h: HoverInfo | null) => void
  onProgress?: (p: number) => void
  stats = { points: 0, lines: 0, fps: 60 }

  private raf = 0
  private last = 0
  private t = 0
  private pointer = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, inside: false, down: false, dragX: 0, yaw: 0, yawV: 0, moved: 0 }
  private ripple = { t: 99, o: new Vector3() }
  private fpsAcc: number[] = []
  private autoDegrade = true
  private canvas: HTMLCanvasElement
  private disposed = false
  private tmpV = new Vector3()
  private tmpQ = new Quaternion()
  private tmpM = new Matrix4()
  private wide = true

  constructor(canvas: HTMLCanvasElement, tier: Tier) {
    this.canvas = canvas
    this.tier = { ...TIERS[tier] }
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false })
    this.renderer.setClearColor(0x000000, 0)
    this.autoDegrade = !new URLSearchParams(location.search).has('lock')
    this.scene.add(this.heroGroup, this.gardenGroup)
    this.resize()
    this.bindPointer()
  }

  /* ---------------------------- loading ---------------------------- */

  async init() {
    const hero = await buildHero(this.shared, 1, (p) => this.onProgress?.(p * 0.85))
    if (this.disposed) {
      hero.dispose()
      return
    }
    this.hero = hero
    this.heroGroup.add(hero.group)
    hero.setQuality(this.tier.quality)
    this.stats.points = Math.round(hero.pointTotal * this.tier.quality)
    this.stats.lines = Math.round(hero.lineTotal * this.tier.quality)
    this.buildPollen()
    this.ready = true
    this.onProgress?.(1)
    this.start()
  }

  /** The rest of the garden is built the first time the camera is about to need it. */
  async buildGarden() {
    if (this.gardenBuilt || this.gardenBuilding) return
    this.gardenBuilding = true
    const g = this.tier.garden
    const q = 0.8 * g
    const tick = () => new Promise<void>((r) => setTimeout(r, 0))
    const cache = new Map<string, GeomHandle>()
    const handleFor = (sp: Species, variant: number) => {
      const k = sp + variant
      let h = cache.get(k)
      if (!h) {
        h = makeHandle(SPECIES[sp].build(variant, q))
        cache.set(k, h)
        this.handles.push(h)
      }
      return h
    }
    const stemH = makeHandle(buildUnitStem(1, 3, 1900))
    this.handles.push(stemH)

    // [species, variant, scatter position, bouquet position, face direction, scale, stem?]
    type Def = { sp: Species; v: number; a: [number, number, number]; b: [number, number, number]; dirA: [number, number, number]; dirB: [number, number, number]; s: number; sb: number; stem: boolean }
    const defs: Def[] = [
      { sp: 'peony', v: 0, a: [-6.2, 0.4, -2.4], b: [-2.5, 0.3, 1.2], dirA: [0.3, 0.7, 0.65], dirB: [-0.5, 0.55, 0.7], s: 1.55, sb: 1.25, stem: true },
      { sp: 'peony', v: 2, a: [-8.6, -1.9, -4.5], b: [2.7, -0.55, 1.1], dirA: [0.2, 0.6, 0.75], dirB: [0.6, 0.55, 0.65], s: 1.4, sb: 1.15, stem: true },
      { sp: 'rose', v: 0, a: [5.8, -0.6, -1.6], b: [-1.15, -1.25, 1.9], dirA: [-0.25, 0.8, 0.55], dirB: [-0.2, 0.55, 0.8], s: 1.45, sb: 1.1, stem: true },
      { sp: 'rose', v: 1, a: [8.4, 1.4, -3.9], b: [1.4, -1.65, 1.8], dirA: [-0.4, 0.7, 0.6], dirB: [0.25, 0.55, 0.8], s: 1.35, sb: 1.05, stem: true },
      { sp: 'rose', v: 2, a: [3.3, 2.7, -5.6], b: [0.15, 2.45, -0.5], dirA: [0, 0.8, 0.6], dirB: [0, 0.7, 0.7], s: 1.2, sb: 1.0, stem: true },
      { sp: 'orchid', v: 0, a: [10.5, -2.4, -6], b: [3.1, -1.1, -0.3], dirA: [0, 1, 0.1], dirB: [0.1, 1, 0.05], s: 1.25, sb: 0.9, stem: false },
      { sp: 'tulip', v: 0, a: [-4.2, -3.0, -0.4], b: [-3.5, -1.1, -0.2], dirA: [0.15, 1, 0.1], dirB: [-0.35, 1, 0.2], s: 1.35, sb: 1.1, stem: true },
      { sp: 'tulip', v: 1, a: [-3.1, -3.5, 0.9], b: [-2.0, -2.0, 1.4], dirA: [0, 1, 0.15], dirB: [-0.2, 1, 0.3], s: 1.3, sb: 1.05, stem: true },
      { sp: 'tulip', v: 3, a: [-5.3, -2.6, -1.8], b: [-3.9, 0.5, -0.6], dirA: [-0.1, 1, 0.1], dirB: [-0.4, 1, 0.1], s: 1.3, sb: 1.05, stem: true },
      { sp: 'anemone', v: 0, a: [2.6, -3.4, 1.4], b: [2.2, -2.1, 1.7], dirA: [0, 1, 0.3], dirB: [0.3, 0.8, 0.6], s: 1.3, sb: 1.05, stem: true },
      { sp: 'hydrangea', v: 0, a: [7.6, -3.2, -2.6], b: [-0.2, -2.2, 0.8], dirA: [0, 1, 0.2], dirB: [0, 1, 0.4], s: 1.35, sb: 1.2, stem: true },
    ]
    const rnd = mulberry32(7)
    for (const d of defs) {
      const h = handleFor(d.sp, d.v)
      const obj = new FlowerObject(h, this.shared, { size: 0.0105 })
      obj.setQuality(1)
      const group = new Group()
      group.add(obj.group)
      let stem: FlowerObject | undefined
      if (d.stem) {
        stem = new FlowerObject(stemH, this.shared, { size: 0.0095 })
        group.add(stem.group)
      }
      const qA = new Quaternion().setFromUnitVectors(UP, new Vector3(...d.dirA).normalize())
      const qB = new Quaternion().setFromUnitVectors(UP, new Vector3(...d.dirB).normalize())
      this.items.push({
        id: d.sp + d.v, species: d.sp, obj, stem, group,
        posA: new Vector3(...d.a), posB: new Vector3(...d.b), qA, qB, scaleA: d.s, scaleB: d.sb, delay: rnd() * 0.25, sway: 0.5 + rnd(),
      })
      this.gardenGroup.add(group)
      this.stats.points += Math.round(h.pointCount * (stem ? 1 : 1))
      await tick()
    }
    // wildflowers in two clumps
    for (const [x, z, s] of [[-7.5, -0.6, 1.5], [6.4, 0.8, 1.4]] as [number, number, number][]) {
      const h = handleFor('wildflower', x < 0 ? 0 : 1)
      const obj = new FlowerObject(h, this.shared, { size: 0.0095 })
      const group = new Group()
      group.add(obj.group)
      this.items.push({
        id: 'wild' + x, species: 'wildflower', obj, group, posA: new Vector3(x, -3.2, z), posB: new Vector3(x * 0.42, -3.0, z + 0.4),
        qA: new Quaternion(), qB: new Quaternion(), scaleA: s, scaleB: s * 0.85, delay: rnd() * 0.2, sway: 1,
      })
      this.gardenGroup.add(group)
      await tick()
    }
    this.items.forEach((i) => (i.group.visible = false))
    this.gardenBuilt = true
    this.gardenBuilding = false
  }

  private buildPollen() {
    const n = this.tier.pollen
    const g = new BufferGeometry()
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    const r = mulberry32(99)
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (r() - 0.5) * 22
      pos[i * 3 + 1] = (r() - 0.5) * 12
      pos[i * 3 + 2] = (r() - 0.5) * 12 - 1
      seed[i] = r()
    }
    g.setAttribute('position', new BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new BufferAttribute(seed, 1))
    const mat = new ShaderMaterial({
      uniforms: { uTime: this.shared.uTime, uScale: this.shared.uPointScale, uAmt: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime; uniform float uScale; uniform float uAmt; attribute float aSeed; varying float vA;
        void main(){
          vec3 p = position;
          p.x += sin(uTime * 0.12 + aSeed * 50.0) * 1.6 + uTime * 0.05 * (aSeed - 0.3);
          p.y += mod(uTime * (0.08 + aSeed * 0.12) + aSeed * 12.0, 12.0) - 6.0;
          p.z += cos(uTime * 0.1 + aSeed * 30.0) * 1.2;
          p.x = mod(p.x + 11.0, 22.0) - 11.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = max(0.5, -mv.z);
          gl_PointSize = uScale * (0.006 + aSeed * 0.007) / d * 1.0;
          vA = (0.25 + 0.6 * aSeed) * uAmt * smoothstep(40.0, 8.0, d);
        }`,
      fragmentShader: /* glsl */ `
        varying float vA;
        void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r = dot(c,c); if(r>1.0) discard; gl_FragColor = vec4(1.0, 0.86, 0.6, vA * (1.0 - r)); }`,
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    })
    this.pollen = new Points(g, mat)
    this.pollen.frustumCulled = false
    this.scene.add(this.pollen)
  }

  /* --------------------------- interaction ------------------------- */

  private bindPointer() {
    const c = this.canvas
    const host = c.parentElement ?? window
    const move = (e: PointerEvent) => {
      const r = c.getBoundingClientRect()
      this.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
      this.pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1)
      this.pointer.px = e.clientX - r.left
      this.pointer.py = e.clientY - r.top
      this.pointer.inside = true
      if (this.pointer.down) {
        const dx = e.movementX
        this.pointer.yawV += dx * 0.0032
        this.pointer.moved += Math.abs(dx) + Math.abs(e.movementY)
      }
    }
    const down = (e: PointerEvent) => {
      this.pointer.down = true
      this.pointer.moved = 0
      ;(e.target as Element).setPointerCapture?.(e.pointerId)
    }
    const up = () => {
      if (this.pointer.down && this.pointer.moved < 6) this.click()
      this.pointer.down = false
    }
    const leave = () => {
      this.pointer.inside = false
      this.onHover?.(null)
    }
    host.addEventListener('pointermove', move as EventListener)
    host.addEventListener('pointerdown', down as EventListener)
    window.addEventListener('pointerup', up)
    host.addEventListener('pointerleave', leave)
    this.unbind = () => {
      host.removeEventListener('pointermove', move as EventListener)
      host.removeEventListener('pointerdown', down as EventListener)
      window.removeEventListener('pointerup', up)
      host.removeEventListener('pointerleave', leave)
    }
  }
  private unbind = () => {}

  private partAtPointer(): { part: HeroPart; sx: number; sy: number } | null {
    if (!this.hero) return null
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    let best: { part: HeroPart; sx: number; sy: number; d: number } | null = null
    for (const p of this.hero.parts) {
      if (!p.label) continue
      this.tmpV.copy(p.center).applyMatrix4(this.heroGroup.matrixWorld)
      const v = this.tmpV.clone().project(this.camera)
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h
      // approx screen radius
      const dist = this.camera.position.distanceTo(this.tmpV)
      const rad = ((p.radius * 0.8) / (dist * Math.tan((this.camera.fov * Math.PI) / 360))) * (h / 2)
      const d = Math.hypot(sx - this.pointer.px, sy - this.pointer.py)
      if (d < rad && (!best || d < best.d)) best = { part: p, sx, sy, d }
    }
    return best
  }

  private click() {
    const hit = this.partAtPointer()
    if (hit) {
      this.ripple.t = 0
      this.ripple.o.copy(hit.part.center).applyMatrix4(this.heroGroup.matrixWorld)
    }
  }

  resetCamera() {
    this.pointer.yaw = 0
    this.pointer.yawV = 0
  }
  setPaused(p: boolean) {
    this.paused = p
  }
  setMotion(m: number) {
    this.motion = m
  }
  setVisible(v: boolean) {
    this.visible = v
  }

  /* ------------------------------ loop ----------------------------- */

  resize() {
    const w = this.canvas.clientWidth || innerWidth
    const h = this.canvas.clientHeight || innerHeight
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.tier.dpr))
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.wide = w / h > 1.05
    this.camera.updateProjectionMatrix()
  }

  start() {
    if (this.raf) return
    this.last = performance.now()
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop)
      if (!this.visible || document.hidden) {
        this.last = now
        return
      }
      const dt = Math.min(0.05, (now - this.last) / 1000)
      this.last = now
      if (!this.paused) this.t += dt * this.motion
      this.frame(dt)
    }
    this.raf = requestAnimationFrame(loop)
  }

  private frame(dt: number) {
    const sh = this.shared
    sh.uTime.value = this.t
    sh.uBreeze.value = this.motion
    const h = this.canvas.clientHeight || innerHeight
    const cam = this.camera
    const P = this.pointer

    // drag inertia
    P.yaw += P.yawV
    P.yawV *= 0.9
    if (!P.down) P.yaw *= 0.985
    P.yaw = Math.max(-0.9, Math.min(0.9, P.yaw))
    P.sx += (P.x - P.sx) * 0.06
    P.sy += (P.y - P.sy) * 0.06

    const m = this.motion
    const c = S.cam
    cam.fov = c.fov
    // narrow screens: pull back so the arrangement stays framed
    const narrow = this.wide ? 1 : 1.0 + Math.min(1.05, (1.05 - cam.aspect) * 1.8)
    cam.position.set(c.x * (this.wide ? 1 : 0.6) + P.sx * 0.45 * m, c.y + P.sy * 0.28 * m, c.z * narrow)
    cam.lookAt(c.lx, c.ly, c.lz)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    sh.uPointScale.value = (h * this.renderer.getPixelRatio()) / (2 * Math.tan((c.fov * Math.PI) / 360))
    const dist = cam.position.distanceTo(this.tmpV.set(c.lx, c.ly, c.lz))
    sh.uFocus.value = dist

    // hero
    const hg = this.heroGroup
    hg.position.set(S.heroX, S.heroY + Math.sin(this.t * 0.5) * 0.04 * m, 0)
    hg.rotation.y = S.heroYaw + P.yaw + Math.sin(this.t * 0.22) * 0.05 * m
    hg.scale.setScalar(S.heroScale)
    hg.updateMatrixWorld(true)
    const hero = this.hero
    if (hero) {
      for (const p of hero.parts) {
        const o = p.obj
        o.set('uReveal', S.reveal)
        o.set('uOpen', S.open)
        o.set('uFade', 1)
        o.setTint(S.exposure, S.exposure, S.exposure)
        o.set('uRippleT', this.ripple.t)
        o.set('uRippleA', 1)
        o.pointMat.uniforms.uRippleO.value.copy(this.ripple.o)
        if (o.lineMat) o.lineMat.uniforms.uRippleO.value.copy(this.ripple.o)
        // delay by kind so the arrangement assembles as stems -> leaves -> blooms
        const d = p.kind === 'stem' ? 0 : p.kind === 'leaf' ? 0.08 : p.kind === 'bud' ? 0.2 : 0.14 + 0.05 * (p.id.length % 3)
        o.set('uDelay', d)
        o.set('uPointerOn', P.inside ? 1 : 0)
      }
    }
    sh.uPointerOn.value = P.inside && !P.down ? 1 : 0
    // pointer in world space: project onto the plane through the hero
    this.tmpV.set(P.x, P.y, 0.5).unproject(cam)
    const dir = this.tmpV.sub(cam.position).normalize()
    const planeZ = 0.4
    const k = (planeZ - cam.position.z) / (dir.z || 1e-4)
    sh.uPointerW.value.copy(cam.position).addScaledVector(dir, k)

    if (this.ripple.t < 90) this.ripple.t += dt * 0.8

    // hover info
    if (this.onHover) {
      if (P.inside && !P.down && S.reveal > 0.9) {
        const hit = this.partAtPointer()
        this.onHover(hit ? { label: hit.part.label!, blurb: hit.part.blurb ?? '', x: hit.sx, y: hit.sy } : null)
      } else if (!P.inside) this.onHover(null)
    }

    // garden
    this.updateGarden()
    if (this.pollen) {
      ;(this.pollen.material as ShaderMaterial).uniforms.uAmt.value = 0.35 + 0.65 * Math.max(S.garden, 0.25) * m
    }

    this.renderer.render(this.scene, cam)
    this.adapt(dt)
  }

  private updateGarden() {
    const a = S.garden
    this.gardenGroup.visible = a > 0.001
    if (!this.gardenBuilt || a <= 0.001) return
    const base = this.tmpV.set(0, -3.0, 0).clone()
    for (const it of this.items) {
      const t = Math.min(1, Math.max(0, (a - it.delay * 0.5) / (1 - it.delay * 0.5)))
      const c = S.compose
      const e = c * c * (3 - 2 * c)
      it.group.visible = t > 0.01
      it.group.position.copy(it.posA).lerp(it.posB, e)
      // gentle drift while scattered
      it.group.position.y += Math.sin(this.t * 0.5 * it.sway + it.posA.x) * 0.08 * this.motion * (1 - e)
      this.tmpQ.copy(it.qA).slerp(it.qB, e)
      it.group.quaternion.copy(this.tmpQ)
      const sc = (it.scaleA + (it.scaleB - it.scaleA) * e) * (0.55 + 0.45 * t)
      it.group.scale.setScalar(sc)
      it.group.updateMatrix()
      it.group.updateMatrixWorld(true)
      it.obj.set('uReveal', t)
      it.obj.set('uOpen', 0.1 + 0.5 * Math.min(1, a * 1.3))
      it.obj.set('uDelay', 0)
      const ex = S.exposure
      it.obj.setTint(ex, ex, ex)
      if (it.stem) {
        // aim the stem from the flower head toward the common base of the bouquet
        const world = it.group.position
        const to = base.clone()
        // before composing, drop stems straight down so they read as growing from the ground
        const groundTo = new Vector3(world.x * 0.97, -4.6, world.z * 0.97)
        to.lerp(groundTo, 1 - e)
        const v = to.sub(world)
        const len = v.length()
        v.normalize()
        const worldQ = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), v)
        const local = it.group.quaternion.clone().invert().multiply(worldQ)
        it.stem.group.quaternion.copy(local)
        it.stem.group.scale.set(1, len / sc, 1)
        it.stem.group.position.set(0, 0, 0)
        it.stem.group.updateMatrix()
        it.stem.set('uReveal', t)
        it.stem.set('uDelay', 0)
        it.stem.setTint(ex, ex, ex)
      }
    }
  }

  private adapt(dt: number) {
    this.fpsAcc.push(dt)
    if (this.fpsAcc.length < 90) return
    const avg = this.fpsAcc.reduce((a, b) => a + b, 0) / this.fpsAcc.length
    this.fpsAcc.length = 0
    this.stats.fps = Math.round(1 / avg)
    if (!this.autoDegrade || !this.hero) return
    // measured: only step down when the frame budget is clearly missed
    if (avg > 0.034 && this.tier.quality > 0.4) {
      this.tier.quality = Math.max(0.36, this.tier.quality * 0.78)
      this.hero.setQuality(this.tier.quality)
      this.items.forEach((i) => i.obj.setQuality(Math.min(1, this.tier.quality / 0.8)))
      this.stats.points = Math.round(this.hero.pointTotal * this.tier.quality)
      if (this.tier.dpr > 1) {
        this.tier.dpr = Math.max(1, this.tier.dpr - 0.25)
        this.resize()
      }
    }
  }

  dispose() {
    this.disposed = true
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.unbind()
    this.hero?.dispose()
    this.items.forEach((i) => {
      i.obj.dispose()
      i.stem?.dispose()
    })
    this.handles.forEach((h) => {
      h.pointGeo.dispose()
      h.lineGeo?.dispose()
    })
    if (this.pollen) {
      this.pollen.geometry.dispose()
      ;(this.pollen.material as PointsMaterial).dispose()
    }
    this.renderer.dispose()
    void this.tmpM
  }
}
