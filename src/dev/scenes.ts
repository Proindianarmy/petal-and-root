import type { FlowerGeom } from '../three/types'
import { SPECIES } from '../three/builders'
import { buildFoliage, buildLeaf } from '../three/builders/foliage'
import { buildLilyBud, buildLily } from '../three/builders/lily'
import { buildPeaceLily } from '../three/builders/species'
import { buildVessel } from '../three/builders/vessel'
import type { VesselOpts } from '../three/builders/vessel'
import type { Species } from '../three/types'

export type N3 = [number, number, number]
export interface Item {
  g: (q: number) => FlowerGeom
  key?: string
  pos: N3
  dir?: N3
  rot?: N3
  roll?: number
  s: number
  open?: number
  size?: number
  tint?: N3
  stem?: { to: N3; bow?: N3; r?: number; count?: number; off?: number }
}
export interface Scn {
  w: number; h: number
  bg: [string, string]
  bgAt?: string; bgShape?: string
  cam: { p: N3; l: N3; fov: number }
  light: N3; lightCol: N3; fill: N3
  spec?: number; exposure?: number; vignette?: number
  shadow?: { x: number; y: number; w: number; h: number; a: number }
  group?: { rot?: N3; pos?: N3 }
  fs?: number // multiplier for flower heads
  items: Item[]
}

/* ---------- builders for items ---------- */
const sp = (s: Species, v: number, seed?: number) => ({ key: `${s}${v}_${seed ?? ''}`, g: (q: number) => SPECIES[s].build(v, q, seed) })
const vessel = (o: VesselOpts, key: string) => ({ key, g: (q: number) => buildVessel(o, Math.min(1.3, q / 1.4)) })
const sprig = (seed: number) => ({ key: 'sprig' + seed, g: (q: number) => buildFoliage(Math.min(1.4, q), seed) })
const leaf = (seed: number, o: Parameters<typeof buildLeaf>[2]) => ({ key: 'leaf' + seed + JSON.stringify(o), g: (q: number) => buildLeaf(Math.min(1.4, q), seed, o) })

/** flower with a stem down to `to` */
const F = (b: { key: string; g: (q: number) => FlowerGeom }, pos: N3, dir: N3, s: number, to: N3, extra: Partial<Item> = {}): Item => ({
  ...b, pos, dir, s, stem: { to, bow: [dir[0] * 0.12, 0, dir[2] * 0.12] }, ...extra,
})
const P = (b: { key: string; g: (q: number) => FlowerGeom }, pos: N3, dir: N3, s: number, extra: Partial<Item> = {}): Item => ({ ...b, pos, dir, s, ...extra })
const UPV: N3 = [0, 1, 0]

/** golden-angle dome of heads */
function dome(n: number, spacing: number, y0: number, drop: number, jitter = 0): { pos: N3; dir: N3 }[] {
  const out: { pos: N3; dir: N3 }[] = []
  for (let i = 0; i < n; i++) {
    const r = spacing * Math.sqrt(i + 0.55)
    const a = i * 2.39996
    const x = Math.cos(a) * r, z = Math.sin(a) * r
    const y = y0 - r * r * drop + jitter * Math.sin(i * 4.1)
    out.push({ pos: [x, y, z], dir: [x * 0.7, 1, z * 0.7] })
  }
  return out
}

export const SCENES: Record<string, Scn> = {}
const W = 540, H = 675

/* 1. Crimson Lily Arrangement: low dark bowl, high three-quarter view, wine ground */
const bowl = vessel({ h: 0.62, r0: 0.62, r1: 1.12, belly: 0.1, bellyAt: 0.3, a: '#231b1d', b: '#5d2f36', rimTone: '#8a6a5a', speckle: 0.1, open: true, wall: 0.05, floor: true, seed: 3 }, 'bowl-lily')
const lilyBase: N3 = [0, 0.5, 0]
SCENES['crimson-lily'] = {
  w: W, h: H, bg: ['#4d1722', '#0b0507'], bgAt: '50% 38%',
  cam: { p: [0.3, 3.0, 7.2], l: [0, 1.2, 0], fov: 27 }, fs: 1.3,
  light: [0.5, 0.9, 0.75], lightCol: [1, 0.88, 0.78], fill: [0.3, 0.24, 0.27],
  shadow: { x: 50, y: 80, w: 70, h: 7, a: 0.7 },
  items: [
    P(bowl, [0, 0, 0], UPV, 1),
    P(sprig(3), [-0.8, 0.42, 0.1], [-1, 0.9, 0.2], 1.35), P(sprig(5), [0.85, 0.4, 0.05], [1, 0.8, 0.1], 1.3), P(sprig(8), [0.1, 0.42, -0.75], [0.1, 0.7, -1], 1.5),
    F(sp('lily', 0, 11), [0, 1.7, 0.05], [0.02, 1, 0.38], 0.5, lilyBase, { roll: 0.3 }),
    F(sp('lily', 0, 18), [-0.9, 1.3, 0.3], [-0.75, 0.62, 0.55], 0.46, lilyBase, { roll: 1.2 }),
    F(sp('lily', 1, 25), [0.85, 1.42, 0.3], [0.75, 0.6, 0.55], 0.44, lilyBase, { roll: 2.4 }),
    F(sp('lily', 0, 32), [0.15, 1.12, 0.85], [0.1, 0.5, 1], 0.42, lilyBase, { roll: 0.8 }),
    F(sp('lily', 2, 39), [-0.35, 1.2, -0.55], [-0.25, 0.9, -0.4], 0.4, lilyBase, { roll: 3.4 }),
    F({ key: 'bud41', g: (q) => buildLilyBud(q, 41) }, [0.55, 2.1, -0.15], [0.3, 1, 0], 0.55, lilyBase),
    F({ key: 'bud43', g: (q) => buildLilyBud(q, 43) }, [-0.5, 1.95, -0.25], [-0.35, 1, 0], 0.45, lilyBase),
  ],
}

/* 2. Blush Peony Bouquet: hand-tied in paper, lying diagonally, from above, on cream */
const wrap = vessel({ h: 1.5, r0: 0.1, r1: 0.95, a: '#efe6d4', b: '#d9c9ab', rimTone: '#f7f0e2', open: true, paper: true, wall: 0.03, seed: 5 }, 'wrap')
const pd = dome(7, 0.4, 2.3, 0.3)
SCENES['blush-peony'] = {
  w: W, h: H, bg: ['#f0e6d3', '#c7b698'], bgAt: '45% 40%',
  cam: { p: [0, 2.2, 8.6], l: [0, 0.5, 0], fov: 30 },
  light: [0.4, 1, 0.5], lightCol: [1, 0.94, 0.86], fill: [0.52, 0.46, 0.46], vignette: 0.22,
  shadow: { x: 36, y: 77, w: 34, h: 5, a: 0.5 },
  group: { rot: [0.2, 0, -0.35], pos: [-1.0, -1.0, 0] }, fs: 1.6,
  items: [
    P(wrap, [0, 0.55, 0], UPV, 1),
    ...pd.map((d, i) => F(sp('peony', i % 3 === 2 ? 1 : 0, 22 + i * 3), d.pos, d.dir, 0.4 - (i > 3 ? 0.03 : 0), [0, 0.3, 0], { roll: i * 1.7 })),
    P(sprig(4), [0.5, 2.2, -0.6], [0.5, 1, -0.5], 1.2), P(sprig(9), [-0.55, 2.1, 0.5], [-0.6, 1, 0.5], 1.1),
  ],
}

/* 3. English Garden Roses: loose bouquet in a slim cream vase, low side view, dusty rose ground */
const slim = vessel({ h: 1.35, r0: 0.34, r1: 0.3, belly: 0.2, bellyAt: 0.35, neck: 0.7, a: '#d5cabb', b: '#f1e9d8', rimTone: '#fffaf0', open: true, wall: 0.035, seed: 7 }, 'vase-cream')
const rb: N3 = [0, 1.15, 0]
SCENES['garden-roses'] = {
  w: W, h: H, bg: ['#6a3a47', '#1a0d14'], bgAt: '55% 35%',
  cam: { p: [2.2, 1.5, 6.4], l: [0, 2.1, 0], fov: 27 }, fs: 1.3,
  light: [-0.5, 0.7, 0.8], lightCol: [1, 0.9, 0.84], fill: [0.32, 0.26, 0.29],
  shadow: { x: 48, y: 82, w: 50, h: 6, a: 0.65 },
  items: [
    P(slim, [0, 0, 0], UPV, 1),
    P(sprig(6), [-0.5, 1.4, 0.1], [-1, 1, 0.2], 1.5), P(sprig(12), [0.5, 1.35, -0.1], [1, 1, -0.1], 1.4),
    F(sp('rose', 2, 21), [0, 2.95, 0.05], [0, 1, 0.3], 0.62, rb),
    F(sp('rose', 1, 27), [-0.7, 2.45, 0.3], [-0.7, 0.9, 0.4], 0.58, rb, { roll: 1 }),
    F(sp('rose', 1, 33), [0.75, 2.6, 0.2], [0.7, 0.9, 0.35], 0.56, rb, { roll: 2 }),
    F(sp('rose', 2, 39), [0.2, 2.2, 0.7], [0.1, 0.6, 1], 0.5, rb, { roll: 3 }),
    F(sp('rose', 3, 45), [-0.4, 2.0, -0.45], [-0.3, 0.8, -0.5], 0.46, rb, { roll: 4 }),
    F(sp('rose', 1, 51), [0.5, 2.15, -0.5], [0.4, 0.8, -0.5], 0.46, rb, { roll: 5 }),
  ],
}

/* 4. White Phalaenopsis Orchid: tall portrait, glazed sage pot, slate ground, rim light */
const pot = vessel({ h: 0.6, r0: 0.4, r1: 0.52, a: '#6e8a78', b: '#a3b8a6', rimTone: '#c4d4c4', speckle: 0.12, open: true, wall: 0.05, floor: true, seed: 9 }, 'pot-sage')
SCENES['white-orchid'] = {
  w: W, h: H, bg: ['#34454b', '#0d1417'], bgAt: '50% 45%',
  cam: { p: [0.6, 2.2, 6.6], l: [0.2, 1.7, 0], fov: 30 },
  light: [0.75, 0.55, 0.65], lightCol: [0.96, 0.98, 1], fill: [0.36, 0.4, 0.44], spec: 1.2,
  shadow: { x: 50, y: 85, w: 44, h: 6, a: 0.6 },
  items: [
    P(pot, [0, 0, 0], UPV, 1),
    P(leaf(14, { L: 1.3, W: 0.34, pitch0: 0.5, bend: -1.1, deep: [0.1, 0.2, 0.12], mid: [0.2, 0.42, 0.24], light: [0.4, 0.62, 0.38] }), [0, 0.6, 0], [0, 0, 0], 1, { rot: [0, 0.4, 0] }),
    P(leaf(16, { L: 1.2, W: 0.34, pitch0: 0.5, bend: -1.1, deep: [0.1, 0.2, 0.12], mid: [0.2, 0.42, 0.24], light: [0.4, 0.62, 0.38] }), [0, 0.6, 0], [0, 0, 0], 1, { rot: [0, 2.9, 0] }),
    P(sp('orchid', 0, 24), [-0.5, 0.6, 0], UPV, 1.45, { size: 1.25 }),
  ],
}

/* 5. Sunset Tulip Bunch: tall ochre vase, low camera, amber ground, ten tulips leaning */
const tall = vessel({ h: 1.5, r0: 0.24, r1: 0.3, belly: 0.04, a: '#7a4a2a', b: '#c48a52', rimTone: '#e0b07a', ribs: 10, ribDepth: 0.01, open: true, wall: 0.035, seed: 11 }, 'vase-ochre')
const tb: N3 = [0, 1.3, 0]
const tul: [number, number, N3, N3, number, number][] = [
  [0, 3.4, [0.0, 1, 0.1], [0, 3.4, 0], 0, 5],
  [-0.55, 3.0, [-0.5, 1, 0.2], [0, 0, 0], 1, 6], [0.6, 3.1, [0.5, 1, 0.1], [0, 0, 0], 3, 7],
  [-1.0, 2.55, [-0.9, 0.8, 0.3], [0, 0, 0], 0, 8], [1.05, 2.6, [0.9, 0.85, 0.2], [0, 0, 0], 3, 9],
  [0.2, 2.7, [0.15, 0.9, 0.9], [0, 0, 0], 0, 10], [-0.35, 2.65, [-0.2, 0.9, -0.8], [0, 0, 0], 3, 11],
  [-1.3, 2.05, [-1, 0.5, 0.2], [0, 0, 0], 0, 12], [1.3, 2.1, [1, 0.5, 0.1], [0, 0, 0], 0, 13], [0.55, 2.3, [0.3, 0.8, -0.8], [0, 0, 0], 3, 14],
]
SCENES['sunset-tulips'] = {
  w: W, h: H, bg: ['#7a4416', '#1d0f06'], bgAt: '50% 40%',
  cam: { p: [0.4, 1.4, 8.6], l: [0, 2.2, 0], fov: 28 }, fs: 1.2,
  light: [-0.7, 0.6, 0.7], lightCol: [1, 0.82, 0.62], fill: [0.34, 0.25, 0.18],
  shadow: { x: 50, y: 86, w: 48, h: 5, a: 0.6 },
  items: [
    P(tall, [0, 0, 0], UPV, 1),
    ...tul.map((t, i) => F(sp('tulip', t[4], 5 + i), [t[0], t[1] - (i % 4) * 0.12, 0.0 + (i % 3) * 0.15 - 0.15], [t[2][0], t[2][1] * (i % 2 ? 0.8 : 1), t[2][2]], 0.66, tb, { roll: i, stem: { to: tb, bow: [t[0] * 0.28 * (i % 2 ? 1 : -0.6), 0, 0.1 * ((i % 3) - 1)] } })),
    P(leaf(21, { L: 1.6, W: 0.2, pitch0: 0.9, bend: -1.4 }), [0, 1.35, 0], [0, 0, 0], 1, { rot: [0, 0.2, 0.9] }),
    P(leaf(23, { L: 1.5, W: 0.2, pitch0: 0.9, bend: -1.4 }), [0, 1.35, 0], [0, 0, 0], 1, { rot: [0, 3.2, 0.9] }),
  ],
}

/* 6. Blue Hydrangea Cloud: wide stone vase, frontal, cool blue ground */
const stone = vessel({ h: 0.95, r0: 0.55, r1: 0.62, belly: 0.3, bellyAt: 0.4, neck: 0.5, a: '#8a7458', b: '#cdb899', rimTone: '#e6d6ba', speckle: 0.06, open: true, wall: 0.05, seed: 13 }, 'vase-stone')
const hb: N3 = [0, 0.8, 0]
SCENES['blue-hydrangea'] = {
  w: W, h: H, bg: ['#34507c', '#0c1424'], bgAt: '50% 38%',
  cam: { p: [0, 2.2, 6.6], l: [0, 1.5, 0], fov: 28 },
  light: [0.3, 0.8, 0.9], lightCol: [0.92, 0.95, 1], fill: [0.28, 0.31, 0.4],
  shadow: { x: 50, y: 84, w: 56, h: 6, a: 0.55 },
  items: [
    P(stone, [0, 0, 0], UPV, 1),
    P(leaf(31, { L: 1.2, W: 0.5, pitch0: 0.6, bend: -1.2 }), [0, 0.95, 0], [0, 0, 0], 1, { rot: [0, 0.2, 0.6] }),
    P(leaf(33, { L: 1.2, W: 0.5, pitch0: 0.6, bend: -1.2 }), [0, 0.95, 0], [0, 0, 0], 1, { rot: [0, 3.3, 0.6] }),
    F(sp('hydrangea', 0, 25), [0, 2.1, 0.1], [0, 1, 0.1], 0.82, hb, { stem: { to: hb, off: 0.45 } }),
    F(sp('hydrangea', 0, 26), [-0.95, 1.75, 0.15], [-0.7, 0.9, 0.2], 0.76, hb, { roll: 2, stem: { to: hb, off: 0.45, bow: [-0.1, 0, 0] } }),
    F(sp('hydrangea', 1, 27), [0.95, 1.8, 0.2], [0.7, 0.9, 0.2], 0.74, hb, { roll: 4, stem: { to: hb, off: 0.45, bow: [0.1, 0, 0] } }),
  ],
}

/* 7. Seasonal Anemone Mix: flat lay from above on deep plum, stems radiating */
const aem: { v: number; pos: N3; s: number; r: number }[] = [
  { v: 2, pos: [-0.15, 0.4, 0.05], s: 0.62, r: 0 }, { v: 0, pos: [0.95, 0.35, -0.55], s: 0.56, r: 1 }, { v: 1, pos: [0.6, 0.3, 0.95], s: 0.55, r: 2 },
  { v: 2, pos: [-1.05, 0.34, 0.65], s: 0.54, r: 3 }, { v: 0, pos: [-0.85, 0.32, -0.8], s: 0.5, r: 4 }, { v: 1, pos: [0.2, 0.28, -1.15], s: 0.5, r: 5 }, { v: 2, pos: [1.5, 0.3, 0.4], s: 0.48, r: 6 },
]
SCENES['anemone-mix'] = {
  w: W, h: H, bg: ['#3d1f4a', '#0d0612'], bgAt: '50% 45%',
  cam: { p: [0.2, 8.4, 0.9], l: [0.1, 0, 0.05], fov: 30 },
  light: [0.3, 1, 0.4], lightCol: [1, 0.92, 0.95], fill: [0.34, 0.27, 0.38],
  items: [
    ...aem.map((a) => F(sp('anemone', a.v, 26 + a.r * 3), a.pos, [0, 1, 0.05], a.s, [0.2, 0.03, 3.1], { roll: a.r * 1.3 })),
    P(sprig(2), [0.0, 0.1, -0.2], [0, 0.2, -1], 1.4, { rot: [-1.4, 0.4, 0] }), P(sprig(7), [-0.3, 0.1, 0.4], [0, 0.2, 1], 1.3, { rot: [-1.4, 2.4, 0.1] }),
  ],
}

/* 8. Potted Peace Lily: stone plinth, close low view, forest ground, side light */
const plinth = vessel({ h: 0.5, r0: 0.7, r1: 0.66, a: '#bdb7aa', b: '#e2ddd0', rimTone: '#efeade', speckle: 0.15, seed: 15, floor: true }, 'plinth')
SCENES['peace-lily'] = {
  w: W, h: H, bg: ['#2f5640', '#0a150e'], bgAt: '50% 40%',
  cam: { p: [1.5, 1.9, 8.0], l: [0, 1.9, 0], fov: 30 },
  light: [0.9, 0.65, 0.5], lightCol: [1, 0.96, 0.86], fill: [0.28, 0.32, 0.28],
  shadow: { x: 50, y: 86, w: 52, h: 6, a: 0.6 },
  items: [
    P(plinth, [0, 0, 0], UPV, 1),
    P({ key: 'peace', g: (q) => buildPeaceLily(0, Math.min(1.4, q), 28) }, [0, 0.5, 0], UPV, 1.35),
  ],
}

/* ---------- supporting art: hero still, collections, journal, custom bouquet ---------- */
const close = (id: string, w: number, h: number, bg: [string, string], items: Item[], cam: Scn['cam'], extra: Partial<Scn> = {}) => {
  SCENES[id] = { w, h, bg, cam, light: [0.5, 0.9, 0.7], lightCol: [1, 0.9, 0.82], fill: [0.3, 0.26, 0.28], items, ...extra }
}
const stalk = (b: { key: string; g: (q: number) => FlowerGeom }, pos: N3, dir: N3, s: number, extra: Partial<Item> = {}) => F(b, pos, dir, s, [pos[0] * 0.6, -1.6, pos[2] * 0.6], extra)

close('col-spring', 640, 520, ['#f0e7d2', '#cdbd9c'], [
  stalk(sp('tulip', 3, 5), [-1.5, 0.6, 0.0], [-0.2, 1, 0.1], 0.7), stalk(sp('tulip', 0, 6), [-0.7, 0.9, 0.3], [0.1, 1, 0.2], 0.72), stalk(sp('tulip', 1, 7), [0.15, 0.7, -0.1], [0.2, 1, 0.1], 0.7),
  stalk(sp('anemone', 0, 26), [0.95, 0.05, 0.5], [0.1, 1, 0.5], 0.52), stalk(sp('anemone', 1, 29), [1.8, 0.15, 0.2], [0.3, 1, 0.5], 0.5),
  stalk(sp('peony', 0, 22), [2.3, 0.7, -0.4], [0.2, 1, 0.5], 0.42),
], { p: [0, 1.0, 7.4], l: [0.3, 0.75, 0], fov: 22 }, { fill: [0.5, 0.46, 0.46], lightCol: [1, 0.95, 0.88], vignette: 0.18 })
close('col-romance', 640, 520, ['#4a1020', '#0b0407'], [
  stalk(sp('rose', 0, 21), [-0.9, 0.5, 0.2], [-0.2, 1, 0.5], 0.78), stalk(sp('rose', 0, 27), [0.3, 0.2, 0.5], [0.2, 1, 0.6], 0.8),
  stalk(sp('lily', 0, 11), [1.5, 0.9, -0.2], [0.4, 0.8, 0.5], 0.52, { roll: 1 }), stalk(sp('rose', 0, 33), [-0.1, 1.0, -0.5], [0, 1, 0.2], 0.62),
], { p: [0, 1.4, 6.0], l: [0.1, 1.0, 0], fov: 24 })
close('col-serene', 640, 520, ['#f1ebe0', '#cfc5b3'], [
  stalk(sp('peony', 1, 22), [-0.7, 0.45, 0.3], [-0.1, 1, 0.6], 0.62), stalk(sp('peony', 0, 25), [0.5, 0.35, 0.6], [0.1, 1, 0.7], 0.58),
  stalk(sp('rose', 2, 21), [1.4, 0.8, -0.1], [0.3, 1, 0.5], 0.6), stalk(sp('peony', 1, 28), [-0.1, 1.1, -0.6], [0, 1, 0.2], 0.5),
], { p: [0, 1.5, 6.2], l: [0.2, 1.0, 0], fov: 24 }, { fill: [0.52, 0.48, 0.48], lightCol: [1, 0.96, 0.9], vignette: 0.15 })
close('col-wild', 640, 520, ['#2c4a37', '#08110b'], [
  P(sp('wildflower', 0, 27), [-1.5, -1.9, 0], UPV, 2.1), P(sp('wildflower', 1, 28), [1.4, -2.0, 0.3], UPV, 2.2), P(sp('wildflower', 0, 31), [0.0, -2.2, -1.0], UPV, 1.9),
], { p: [0, 0.8, 7.2], l: [0, 0.5, 0], fov: 30 }, { lightCol: [1, 0.96, 0.85], fill: [0.4, 0.4, 0.34], vignette: 0.25 })
close('col-gift', 640, 520, ['#2a3438', '#0a0e10'], [
  P(sp('orchid', 1, 24), [-1.0, -1.2, 0], UPV, 1.25), P(buildPeaceItem(), [1.6, -1.2, 0], UPV, 1.1),
], { p: [0, 1.0, 7.0], l: [0.2, 0.7, 0], fov: 28 }, { lightCol: [0.94, 0.97, 1] })
function buildPeaceItem() { return { key: 'peaceG', g: (q: number) => buildPeaceLily(0, Math.min(1.2, q), 28) } }

const jart = (id: string, species: Species, v: number, seed: number, bg: [string, string], k: number, extra: Partial<Scn> = {}, it: Partial<Item> = {}) => {
  const f = SPECIES[species].frame
  close(id, 640, 400, bg, [P(sp(species, v, seed), [0, 0, 0], UPV, 1, { open: 0.4, ...it })], { p: [0, f.y + f.dist * k * 0.34, f.dist * k], l: [0, f.y * 0.95, 0], fov: 30 }, extra)
}
jart('j-lily', 'lily', 0, 11, ['#4d1722', '#0b0507'], 0.78)
jart('j-rose', 'rose', 1, 27, ['#5c3340', '#150a10'], 0.95)
jart('j-orchid', 'orchid', 0, 24, ['#34454b', '#0d1417'], 0.95, { lightCol: [0.96, 0.98, 1], fill: [0.36, 0.4, 0.44] }, { pos: [-0.55, 0, 0] })
close('j-tulip', 640, 400, ['#7a4416', '#1d0f06'], [
  stalk(sp('tulip', 0, 5), [-0.9, 0.9, 0], [-0.25, 1, 0.1], 0.8), stalk(sp('tulip', 3, 6), [0.0, 1.3, 0.2], [0.05, 1, 0.1], 0.86), stalk(sp('tulip', 1, 7), [0.95, 0.8, 0], [0.3, 1, 0.1], 0.8),
  P(leaf(21, { L: 1.6, W: 0.2, pitch0: 0.9, bend: -1.4 }), [0, -1.2, 0], [0, 0, 0], 1, { rot: [0, 0.2, 0.9] }),
], { p: [0, 0.9, 7.2], l: [0, 0.6, 0], fov: 28 }, { lightCol: [1, 0.82, 0.62], fill: [0.34, 0.25, 0.18] })
close('j-hydrangea', 640, 400, ['#34507c', '#0c1424'], [
  stalk(sp('hydrangea', 0, 25), [-0.55, 0.9, 0], [-0.1, 1, 0.1], 0.82), stalk(sp('hydrangea', 1, 27), [1.15, 0.5, 0.3], [0.2, 1, 0.1], 0.72),
  P(leaf(31, { L: 1.2, W: 0.5, pitch0: 0.6, bend: -1.2 }), [0.3, -1.0, 0.4], [0, 0, 0], 1, { rot: [0, 0.2, 0.6] }),
], { p: [0, 0.6, 7.4], l: [0.2, 0.5, 0], fov: 28 }, { lightCol: [0.92, 0.95, 1], fill: [0.28, 0.31, 0.4] })

SCENES['bouquet-custom'] = {
  w: 400, h: 400, bg: ['#2a3f31', '#0e1812'], cam: { p: [0, 1.5, 4.6], l: [0, 0.9, 0], fov: 30 },
  light: [0.5, 0.9, 0.7], lightCol: [1, 0.92, 0.84], fill: [0.3, 0.3, 0.3], vignette: 0.3,
  items: [
    ...dome(7, 0.3, 1.15, 0.3).map((d, i) => F(sp(i % 3 === 0 ? 'peony' : i % 3 === 1 ? 'rose' : 'lily', i % 3 === 2 ? 1 : 0, 20 + i * 2), d.pos, d.dir, i % 3 === 2 ? 0.34 : 0.36, [0, -1.2, 0])),
    P(sprig(3), [-0.8, 0.5, 0.2], [-1, 0.8, 0.2], 1.1), P(sprig(8), [0.8, 0.5, 0.0], [1, 0.8, 0.0], 1.1),
  ],
}
void buildLily

close('hero-still', 1200, 800, ['#2a0e16', '#060606'], [
  stalk(sp('lily', 0, 11), [0, 1.2, 0], [0.02, 0.62, 0.78], 1.0, { roll: 0.4 }),
  stalk(sp('lily', 1, 18), [-2.0, 0.5, -0.5], [-0.5, 0.55, 0.66], 0.88, { roll: 1.9 }),
  stalk(sp('lily', 2, 25), [2.0, 0.9, -0.3], [0.52, 0.5, 0.7], 0.84, { roll: 3.3 }),
  stalk({ key: 'bud41', g: (q) => buildLilyBud(q, 41) }, [-0.95, 1.9, -0.3], [-0.35, 1, 0.1], 0.95),
], { p: [0, 0.4, 10.5], l: [0, -0.3, 0], fov: 34 })
