import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { SPECIES } from '../three/builders'
import { buildUnitStem } from '../three/builders/foliage'
import { FlowerObject, makeHandle } from '../three/object'
import { makeShared } from '../three/material'
import type { Species } from '../three/types'

const q = new URLSearchParams(location.search)
const W = +(q.get('w') ?? 800), H = +(q.get('h') ?? 1000)
const sp = (q.get('s') ?? 'lily') as Species
const variant = +(q.get('v') ?? 0)
const n = +(q.get('n') ?? 1)
const zoom = +(q.get('z') ?? 1)
const el = +(q.get('el') ?? 0.4)
const c1 = q.get('c1') ?? '#1d0a10', c2 = q.get('c2') ?? '#050505'
const stemOn = q.get('stem') === '1'
document.body.style.background = `radial-gradient(ellipse at 50% 38%, ${c1} 0%, ${c2} 78%)`

const renderer = new WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true })
renderer.setSize(W, H); renderer.setPixelRatio(2); renderer.setClearColor(0, 0)
document.body.appendChild(renderer.domElement)
const info = SPECIES[sp]
const fov = 30
const cam = new PerspectiveCamera(fov, W / H, 0.1, 100)
const dist = info.frame.dist * zoom * (H / W > 1 ? 1.12 : 0.95)
cam.position.set(0, info.frame.y + dist * el, dist)
cam.lookAt(0, info.frame.y * 0.9, 0)
const sh = makeShared()
sh.uPointScale.value = (H * 2) / (2 * Math.tan((fov * Math.PI) / 360))
sh.uFocus.value = dist
sh.uBreeze.value = 0
const scene = new Scene()
const h = makeHandle(info.build(variant, 1.0, undefined))
const stemH = stemOn ? makeHandle(buildUnitStem(1, 3, 2400)) : null
const spread = info.frame.dist * 0.2
const layout: [number, number, number, number, number][] = [
  [0, 0, 0, 0, 1], [-1.0, -0.05, -0.5, 0.35, 0.9], [1.0, 0.1, -0.7, -0.3, 0.92], [0.2, 0.25, -1.5, 0.1, 0.8], [-0.4, 0.3, 0.9, 0.2, 0.8],
]
for (let i = 0; i < n; i++) {
  const [x, y, z, rot, s] = layout[i]
  const obj = new FlowerObject(h, sh, { size: 0.0105 })
  obj.set('uOpen', +(q.get('open') ?? 0.35))
  obj.group.position.set(x * spread, y * spread, z * spread)
  obj.group.rotation.set(0.12 * (i % 2 ? 1 : -1), rot * 2.2 + i, 0.1 * rot)
  obj.group.scale.setScalar(s)
  scene.add(obj.group)
  if (stemH) {
    const st = new FlowerObject(stemH, sh, { size: 0.0095 })
    st.group.position.set(x * spread, y * spread - 0.03, z * spread)
    st.group.scale.set(1, 3.2, 1)
    scene.add(st.group)
  }
}
renderer.render(scene, cam)
;(window as unknown as Record<string, unknown>).done = { ok: true }
