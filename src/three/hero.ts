import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three'
import { buildLily, buildLilyBud, buildWiltedLily } from './builders/lily'
import { buildLeaf, buildStem } from './builders/foliage'
import type { FlowerGeom } from './types'
import { FlowerObject, makeHandle } from './object'
import type { GeomHandle } from './object'
import type { SharedUniforms } from './material'

export interface HeroPart {
  id: string
  kind: 'lily' | 'wilted' | 'bud' | 'leaf' | 'stem'
  obj: FlowerObject
  /** local-space centre of the part, for hover hit-testing */
  center: Vector3
  radius: number
  label?: string
  blurb?: string
  swayAmp: number
  swayPhase: number
  base: { r: Euler }
}

export interface Hero {
  group: Group
  parts: HeroPart[]
  handles: GeomHandle[]
  pointTotal: number
  lineTotal: number
  setQuality(q: number): void
  dispose(): void
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0))
const up = new Vector3(0, 1, 0)

/** orientation that points a flower's +Y along `dir`, with a roll about it */
function orient(dir: Vector3, roll = 0) {
  const q = new Quaternion().setFromUnitVectors(up, dir.clone().normalize())
  const qr = new Quaternion().setFromAxisAngle(up, roll)
  return q.multiply(qr)
}

interface Slot {
  id: string
  label: string
  blurb: string
  pos: [number, number, number]
  dir: [number, number, number]
  roll: number
  scale: number
  stemTo: [number, number, number]
  stemBow: [number, number, number]
}

/**
 * The central arrangement: three open lilies, one fading lily, one unopened bud,
 * five leaves and the stems that tie them together.
 * Particle total at quality 1 is ~370k.
 */
export async function buildHero(shared: SharedUniforms, quality = 1, onProgress?: (p: number) => void): Promise<Hero> {
  const group = new Group()
  const parts: HeroPart[] = []
  const handles: GeomHandle[] = []
  let pointTotal = 0
  let lineTotal = 0
  const total = 16
  let done = 0
  const step = async () => {
    done++
    onProgress?.(done / total)
    await tick()
  }

  const add = (g: FlowerGeom, id: string, kind: HeroPart['kind'], m: Matrix4, extra: Partial<HeroPart> = {}, size = 0.0105) => {
    const h = makeHandle(g)
    handles.push(h)
    pointTotal += h.pointCount
    lineTotal += h.lineCount
    const obj = new FlowerObject(h, shared, { size })
    obj.group.matrixAutoUpdate = false
    obj.group.matrix.copy(m)
    obj.group.matrixWorldNeedsUpdate = true
    group.add(obj.group)
    const p = new Vector3().setFromMatrixPosition(m)
    parts.push({
      id, kind, obj, center: p, radius: g.radius * (m.getMaxScaleOnAxis()), swayAmp: 0, swayPhase: Math.random() * 6,
      base: { r: new Euler() }, ...extra,
    })
    return obj
  }

  const slots: Slot[] = [
    { id: 'lily-main', label: 'Crimson lily', blurb: 'The signature bloom. Six tepals, a freckled throat and a crown of pollen-tipped stamens.', pos: [0.0, 0.85, 0.0], dir: [0.02, 0.62, 0.78], roll: 0.4, scale: 1.0, stemTo: [0.1, -2.7, -0.1], stemBow: [0.0, 0.0, 0.0] },
    { id: 'lily-left', label: 'Rose lily', blurb: 'Rose-pink tepals fade to pale edges.', pos: [-2.05, 0.15, -0.55], dir: [-0.5, 0.55, 0.66], roll: 1.9, scale: 0.88, stemTo: [-0.25, -2.7, -0.15], stemBow: [-0.5, 0.0, 0.0] },
    { id: 'lily-right', label: 'Blush lily', blurb: 'A softer bloom turned toward the light.', pos: [2.0, 0.65, -0.35], dir: [0.52, 0.5, 0.7], roll: 3.3, scale: 0.84, stemTo: [0.35, -2.7, -0.2], stemBow: [0.4, 0.0, 0.0] },
  ]

  // open lilies
  const variants = [0, 1, 2]
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]
    const g = buildLily(variants[i], quality, 11 + i * 7)
    const q = orient(new Vector3(...s.dir), s.roll)
    const m = new Matrix4().compose(new Vector3(...s.pos), q, new Vector3(s.scale, s.scale, s.scale))
    add(g, s.id, 'lily', m, { label: s.label, blurb: s.blurb, swayAmp: 0.03 })
    await step()
  }

  // wilted lily, drooping low on the right
  {
    const pos = new Vector3(1.25, -1.15, 0.45)
    const q = orient(new Vector3(0.45, 0.28, 0.85), 0.7)
    const m = new Matrix4().compose(pos, q, new Vector3(0.78, 0.78, 0.78))
    add(buildWiltedLily(quality, 31), 'lily-wilted', 'wilted', m, { label: 'Fading lily', blurb: 'Beauty at every stage. The petals soften, droop and turn gold.', swayAmp: 0.05 })
    await step()
  }

  // bud, top left
  {
    const pos = new Vector3(-0.95, 1.55, -0.3)
    const q = orient(new Vector3(-0.35, 1.0, 0.1), 0.2)
    const m = new Matrix4().compose(pos, q, new Vector3(0.95, 0.95, 0.95))
    add(buildLilyBud(quality, 41), 'lily-bud', 'bud', m, { label: 'Lily bud', blurb: 'Still closed, ribbed and green. It opens in a few days.', swayAmp: 0.025 })
    await step()
  }

  // leaves fan out from the base
  const leafDefs = [
    { az: -2.6, tilt: 0.0, L: 2.9, s: 1.0, id: 'leaf-1' },
    { az: -1.5, tilt: 0.2, L: 2.5, s: 1.0, id: 'leaf-2' },
    { az: 0.35, tilt: 0.1, L: 2.7, s: 1.0, id: 'leaf-3' },
    { az: 1.2, tilt: 0.15, L: 2.3, s: 1.0, id: 'leaf-4' },
    { az: 2.45, tilt: 0.0, L: 3.1, s: 1.0, id: 'leaf-5' },
  ]
  for (let i = 0; i < leafDefs.length; i++) {
    const d = leafDefs[i]
    const g = buildLeaf(quality, 5 + i * 3, { L: d.L, W: 0.22, pitch0: 0.55 + 0.25 * (i % 2), bend: -2.0 })
    // leaf runs along +X in local space; yaw it around Y and sit it at the stem base
    const q = new Quaternion().setFromEuler(new Euler(0, d.az, 0.0))
    const m = new Matrix4().compose(new Vector3(0.0, -2.55, 0.0), q, new Vector3(d.s, d.s, d.s))
    add(g, d.id, 'leaf', m, { swayAmp: 0.04 + 0.01 * i })
    await step()
  }

  // stems from each flower to the common base
  const mkStem = (from: Vector3, to: Vector3, bow: Vector3, seed: number, id: string, count = 5200) => {
    const mid = from.clone().lerp(to, 0.5).add(bow)
    const p1 = from.clone().lerp(mid, 0.9)
    const p2 = to.clone().lerp(mid, 0.45)
    const g = buildStem([from.x, from.y, from.z], [p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z], [to.x, to.y, to.z], quality, seed, 0.045, 0.028, count)
    add(g, id, 'stem', new Matrix4(), { swayAmp: 0.0 }, 0.0095)
  }
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i]
    const axis = new Vector3(...s.dir).normalize()
    // start just below the flower centre along its negative axis
    const from = new Vector3(...s.pos).addScaledVector(axis, -0.08)
    mkStem(from, new Vector3(...s.stemTo), new Vector3(...s.stemBow), 3 + i, 'stem-' + i)
    await step()
  }
  mkStem(new Vector3(1.25, -1.15, 0.45).add(new Vector3(-0.1, -0.05, -0.1)), new Vector3(0.3, -2.7, -0.1), new Vector3(0.5, -0.1, 0.1), 9, 'stem-wilted', 4200)
  await step()
  mkStem(new Vector3(-0.95, 1.55, -0.3), new Vector3(-0.2, -2.7, -0.1), new Vector3(-0.55, 0.2, 0.0), 12, 'stem-bud', 4600)
  await step()
  // a couple of loose accent blades to anchor the base
  mkStem(new Vector3(0.2, -2.7, 0), new Vector3(0.9, -2.55, 0.15), new Vector3(0, -0.2, 0), 20, 'stem-base', 900)
  await step()

  const setQuality = (q: number) => parts.forEach((p) => p.obj.setQuality(q))
  const dispose = () => {
    parts.forEach((p) => p.obj.dispose())
    handles.forEach((h) => {
      h.pointGeo.dispose()
      h.lineGeo?.dispose()
    })
    group.clear()
  }
  return { group, parts, handles, pointTotal, lineTotal, setQuality, dispose }
}
