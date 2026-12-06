import { Euler, Group, PerspectiveCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three'
import type { FlowerGeom } from '../three/types'
import { FlowerObject, makeHandle } from '../three/object'
import { makeShared } from '../three/material'
import { buildStem } from '../three/builders/foliage'
import { SCENES } from './scenes'
import type { Item, N3 } from './scenes'

const q = new URLSearchParams(location.search)
const id = q.get('id') ?? 'crimson-lily'
const quality = +(q.get('q') ?? 1.6)
const dpr = +(q.get('dpr') ?? 2)
const sc = SCENES[id]
const W = +(q.get('w') ?? sc.w), H = +(q.get('h') ?? sc.h)

const stage = document.getElementById('stage')!
stage.style.width = W + 'px'; stage.style.height = H + 'px'
stage.style.background = `radial-gradient(ellipse ${sc.bgShape ?? '75% 70%'} at ${sc.bgAt ?? '50% 42%'}, ${sc.bg[0]} 0%, ${sc.bg[1]} 100%)`
if (sc.shadow) {
  const s = document.createElement('div'); s.className = 'sh'
  const { x, y, w, h, a } = sc.shadow
  s.style.cssText += `left:${x - w / 2}%;top:${y - h / 2}%;width:${w}%;height:${h}%;background:rgba(0,0,0,${a})`
  stage.appendChild(s)
}
const renderer = new WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true })
renderer.setSize(W, H); renderer.setPixelRatio(dpr); renderer.setClearColor(0, 0)
stage.appendChild(renderer.domElement)

const vig = document.createElement('div'); vig.className = 'vig'
vig.style.background = `radial-gradient(ellipse 85% 80% at 50% 48%, transparent 55%, rgba(0,0,0,${sc.vignette ?? 0.35}) 100%)`
stage.appendChild(vig)
const grain = document.createElement('div'); grain.className = 'grain'
grain.style.backgroundImage = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.6'/></svg>")`
stage.appendChild(grain)

const cam = new PerspectiveCamera(sc.cam.fov, W / H, 0.1, 100)
cam.position.set(...sc.cam.p)
cam.lookAt(...sc.cam.l)
const sh = makeShared()
sh.uPointScale.value = (H * dpr) / (2 * Math.tan((sc.cam.fov * Math.PI) / 360))
sh.uFocus.value = new Vector3(...sc.cam.p).distanceTo(new Vector3(...sc.cam.l))
sh.uBreeze.value = 0
sh.uLightDir.value.set(...sc.light)
const scene = new Scene()
const root = new Group()
if (sc.group?.rot) root.rotation.set(...sc.group.rot)
if (sc.group?.pos) root.position.set(...sc.group.pos)
scene.add(root)

const UP = new Vector3(0, 1, 0)
const sizeBase = +(q.get('sz') ?? 0.0078)
const mat = { fill: sc.fill, light: sc.lightCol, spec: sc.spec ?? 0.35, exposure: sc.exposure ?? 1, size: sizeBase }
const cache = new Map<string, ReturnType<typeof makeHandle>>()
let total = 0
const handle = (it: Item) => {
  const k = it.key ?? it.g.toString()
  let h = cache.get(k)
  if (!h) { h = makeHandle(it.g(quality)); cache.set(k, h) }
  return h
}
const v3 = (a: N3) => new Vector3(...a)
for (const it of sc.items) {
  const h = handle(it)
  const o = new FlowerObject(h, sh, { ...mat, size: sizeBase * (it.size ?? 1) })
  o.set('uOpen', it.open ?? 0.35)
  if (it.tint) o.setTint(...it.tint)
  const g = new Group()
  g.position.copy(v3(it.pos))
  if (it.rot) g.quaternion.setFromEuler(new Euler(...it.rot))
  else {
    const d = v3(it.dir ?? [0, 1, 0]).normalize()
    g.quaternion.setFromUnitVectors(UP, d).multiply(new Quaternion().setFromAxisAngle(UP, it.roll ?? 0))
  }
  g.scale.setScalar(it.s * (it.stem ? (sc.fs ?? 1) : 1))
  g.add(o.group)
  root.add(g)
  total += h.pointCount
  if (it.stem) {
    const d = v3(it.dir ?? [0, 1, 0]).normalize()
    const from = v3(it.pos).addScaledVector(d, -(it.stem.off ?? 0.04) * it.s * (sc.fs ?? 1))
    const to = v3(it.stem.to)
    const bow = v3(it.stem.bow ?? [0, 0, 0])
    const p1 = from.clone().lerp(to, 0.35).add(bow)
    const p2 = from.clone().lerp(to, 0.7).add(bow.clone().multiplyScalar(0.5))
    const r = it.stem.r ?? 0.02
    const sg = buildStem(from.toArray(), p1.toArray(), p2.toArray(), to.toArray(), quality, 3 + Math.round(from.x * 17), r * 1.2, r * 0.8, it.stem.count ?? 2600)
    const so = new FlowerObject(makeHandle(sg), sh, { ...mat, size: sizeBase * 0.95 })
    root.add(so.group)
    total += sg.points.count
  }
}
renderer.render(scene, cam)
;(window as unknown as Record<string, unknown>).done = { id, total, W, H }
