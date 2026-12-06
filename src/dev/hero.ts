import { PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { buildHero } from '../three/hero'
import { makeShared } from '../three/material'

const q = new URLSearchParams(location.search)
const W = +(q.get('w') ?? 1440), H = +(q.get('h') ?? 900)
const renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 1)
document.body.appendChild(renderer.domElement)
const scene = new Scene()
const fov = 34
const cam = new PerspectiveCamera(fov, W / H, 0.1, 100)
const dist = +(q.get('d') ?? 11)
cam.position.set(+(q.get('x') ?? 0), +(q.get('y') ?? 0.2), dist)
cam.lookAt(+(q.get('lx') ?? 0), +(q.get('ly') ?? -0.2), 0)
const sh = makeShared()
sh.uPointScale.value = H / (2 * Math.tan((fov * Math.PI) / 360))
sh.uFocus.value = dist
const t0 = performance.now()
buildHero(sh, +(q.get('q') ?? 1)).then((hero) => {
  const t1 = performance.now()
  scene.add(hero.group)
  renderer.render(scene, cam)
  ;(window as unknown as Record<string, unknown>).done = { points: hero.pointTotal, lines: hero.lineTotal, buildMs: Math.round(t1 - t0) }
})
