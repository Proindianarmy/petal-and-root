import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { SPECIES } from '../three/builders'
import { FlowerObject, makeHandle } from '../three/object'
import { makeShared } from '../three/material'
import type { Species } from '../three/types'

const q = new URLSearchParams(location.search)
const W = +(q.get('w') ?? 1500), H = +(q.get('h') ?? 1000)
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
renderer.setSize(W, H)
renderer.setPixelRatio(1)
renderer.setClearColor(+(q.get('bg') ?? '0x0a0c0a'), 1)
renderer.setScissorTest(true)
document.body.appendChild(renderer.domElement)

const list = (q.get('s') ?? 'lily,rose,peony,tulip,orchid,hydrangea,anemone,wildflower,peacelily').split(',') as Species[]
const variant = +(q.get('v') ?? 0)
const cols = Math.min(list.length, +(q.get('cols') ?? 3))
const rows = Math.ceil(list.length / cols)
const tw = Math.floor(W / cols), th = Math.floor(H / rows)
const stats: Record<string, number> = {}
const t0 = performance.now()
list.forEach((id, i) => {
  const info = SPECIES[id]
  const g = info.build(variant, +(q.get('q') ?? 1))
  const h = makeHandle(g)
  stats[id] = h.pointCount
  const sh = makeShared()
  const fov = 32
  const cam = new PerspectiveCamera(fov, tw / th, 0.1, 100)
  const dist = info.frame.dist * (+(q.get('z') ?? 1))
  cam.position.set(0, info.frame.y + dist * +(q.get('el') ?? 0.42), dist)
  cam.lookAt(0, info.frame.y, 0)
  sh.uPointScale.value = th / (2 * Math.tan((fov * Math.PI) / 360))
  sh.uFocus.value = dist
  const obj = new FlowerObject(h, sh, { size: +(q.get('sz') ?? 0.0105) })
  obj.set('uOpen', 0.3)
  sh.uBreeze.value = 0
  const sc = new Scene()
  sc.add(obj.group)
  const cx = (i % cols) * tw, cy = H - (Math.floor(i / cols) + 1) * th
  renderer.setViewport(cx, cy, tw, th)
  renderer.setScissor(cx, cy, tw, th)
  renderer.render(sc, cam)
})
;(window as unknown as Record<string, unknown>).done = { stats, ms: performance.now() - t0 }
