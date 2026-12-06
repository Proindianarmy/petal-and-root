import type { FlowerGeom, Species, VariantInfo } from '../types'
import { buildFoliage } from './foliage'
import { LILY_VARIANTS, buildLily } from './lily'
import {
  ANEMONE_VARIANTS, HYDRANGEA_VARIANTS, ORCHID_VARIANTS, PEACE_VARIANTS, PEONY_VARIANTS, ROSE_VARIANTS, TULIP_VARIANTS, WILD_VARIANTS,
  buildAnemone, buildHydrangea, buildOrchid, buildPeaceLily, buildPeony, buildRose, buildTulip, buildWildflowers,
} from './species'

export interface SpeciesInfo {
  id: Species
  name: string
  latin: string
  blurb: string
  traits: string[]
  season: string
  variants: VariantInfo[]
  build: (variant: number, quality: number, seed?: number) => FlowerGeom
  /** orbit distance that frames the whole flower, and the look-at height */
  frame: { dist: number; y: number }
  hotspots: { label: string; text: string; at: [number, number, number] }[]
}

export const SPECIES: Record<Species, SpeciesInfo> = {
  lily: {
    id: 'lily', name: 'Lily', latin: 'Lilium', season: 'Summer', variants: LILY_VARIANTS,
    blurb: 'Six sweeping tepals, a freckled throat and a crown of pollen-tipped stamens. The lily is the signature of the garden.',
    traits: ['Fragrant', 'Long vase life', 'Statement stem'],
    build: (v, q, s) => buildLily(v, q, s ?? 11), frame: { dist: 4.2, y: 0.2 },
    hotspots: [
      { label: 'Anthers', text: 'Pollen-bearing tips. Handle gently, the colour stains.', at: [0.45, 0.28, 0.1] },
      { label: 'Tepals', text: 'Petals and sepals look alike, so a lily shows six.', at: [-0.7, 0.05, 0.3] },
      { label: 'Throat', text: 'Gold and green nectar guides near the centre.', at: [0, 0.05, 0] },
    ],
  },
  rose: {
    id: 'rose', name: 'Garden rose', latin: 'Rosa', season: 'Spring to autumn', variants: ROSE_VARIANTS,
    blurb: 'Dozens of petals spiral inward around a tight heart. Garden roses open fuller and softer than florist roses.',
    traits: ['Spiral bloom', 'Scented', 'Layered petals'],
    build: (v, q, s) => buildRose(v, q, s ?? 21), frame: { dist: 3.4, y: 0.4 },
    hotspots: [
      { label: 'Heart', text: 'The innermost petals stay tightly rolled until the last day.', at: [0, 0.4, 0] },
      { label: 'Outer petals', text: 'These guard petals can be removed to speed up opening.', at: [0.55, 0.25, 0.3] },
    ],
  },
  peony: {
    id: 'peony', name: 'Peony', latin: 'Paeonia', season: 'Late spring', variants: PEONY_VARIANTS,
    blurb: 'Silky, ruffled and enormous. A peony is dozens of petals gathered into one soft cloud.',
    traits: ['Ruffled', 'Short season', 'Opens fully'],
    build: (v, q, s) => buildPeony(v, q, s ?? 22), frame: { dist: 4.2, y: 0.4 },
    hotspots: [
      { label: 'Golden heart', text: 'A ring of stamens sits inside the petals.', at: [0, 0.3, 0] },
      { label: 'Ruffled edge', text: 'Each petal frills at the rim as it opens.', at: [0.7, 0.2, 0.4] },
    ],
  },
  tulip: {
    id: 'tulip', name: 'Tulip', latin: 'Tulipa', season: 'Spring', variants: TULIP_VARIANTS,
    blurb: 'Six petals fold into a smooth cup, and keep growing in the vase. Tulips lean toward the light.',
    traits: ['Keeps growing', 'Cup shaped', 'Spring only'],
    build: (v, q, s) => buildTulip(v, q, s ?? 23), frame: { dist: 4.2, y: 0.55 },
    hotspots: [
      { label: 'Petal fold', text: 'A soft ridge runs down the centre of each petal.', at: [0.2, 0.6, 0.15] },
      { label: 'Tip', text: 'Petals taper to a gentle point.', at: [0, 1.05, 0] },
    ],
  },
  orchid: {
    id: 'orchid', name: 'Phalaenopsis orchid', latin: 'Phalaenopsis', season: 'All year', variants: ORCHID_VARIANTS,
    blurb: 'Two broad petals, three narrow sepals and a lip. A single arching spray can flower for months.',
    traits: ['Long-lasting', 'Indoor friendly', 'Arching spray'],
    build: (v, q, s) => buildOrchid(v, q, s ?? 24), frame: { dist: 4.6, y: 0.8 },
    hotspots: [
      { label: 'Lip', text: 'The labellum is a landing pad for pollinators.', at: [0.2, 0.7, 0.3] },
      { label: 'Buds', text: 'Flowers open from the base toward the tip.', at: [0.85, 1.4, 0.1] },
    ],
  },
  hydrangea: {
    id: 'hydrangea', name: 'Hydrangea', latin: 'Hydrangea macrophylla', season: 'Summer', variants: HYDRANGEA_VARIANTS,
    blurb: 'Hundreds of tiny four-petal florets gather into one round head. Soil chemistry can shift the colour.',
    traits: ['Thirsty', 'Voluminous', 'Dries beautifully'],
    build: (v, q, s) => buildHydrangea(v, q, s ?? 25), frame: { dist: 3.8, y: 0.3 },
    hotspots: [{ label: 'Florets', text: 'Each head is made of many small four-petal florets.', at: [0.5, 0.4, 0.3] }],
  },
  anemone: {
    id: 'anemone', name: 'Anemone', latin: 'Anemone coronaria', season: 'Late winter to spring', variants: ANEMONE_VARIANTS,
    blurb: 'Silky petals around a dark heart. Anemones close at night and reopen in the morning light.',
    traits: ['Dark centre', 'Opens and closes', 'Cool season'],
    build: (v, q, s) => buildAnemone(v, q, s ?? 26), frame: { dist: 2.8, y: 0.05 },
    hotspots: [{ label: 'Dark heart', text: 'A dome of dark stamens contrasts with the petals.', at: [0, 0.1, 0] }],
  },
  wildflower: {
    id: 'wildflower', name: 'Wildflowers', latin: 'Mixed meadow', season: 'Whatever is growing', variants: WILD_VARIANTS,
    blurb: 'A loose meadow handful with tiny flowers, seed heads and drifting pollen.',
    traits: ['Informal', 'Seasonal', 'Pollinator friendly'],
    build: (v, q, s) => buildWildflowers(v, q, s ?? 27), frame: { dist: 5.2, y: 0.95 },
    hotspots: [{ label: 'Meadow', text: 'The mix changes with the weeks.', at: [0.2, 1.0, 0] }],
  },
  peacelily: {
    id: 'peacelily', name: 'Peace lily', latin: 'Spathiphyllum', season: 'All year', variants: PEACE_VARIANTS,
    blurb: 'Glossy leaves and white spathes. Droops when thirsty and perks up within hours of watering.',
    traits: ['Low light', 'Easy care', 'Air-friendly'],
    build: (v, q, s) => buildPeaceLily(v, q, s ?? 28), frame: { dist: 5.2, y: 0.3 },
    hotspots: [{ label: 'Spathe', text: 'The white spathe is a leaf. The tiny flowers sit on the spike.', at: [0.2, 1.3, 0] }],
  },
  foliage: {
    id: 'foliage', name: 'Seasonal foliage', latin: 'Eucalyptus and friends', season: 'Year round', variants: [{ id: 0, name: 'Silver green', swatch: '#8fb0a0' }],
    blurb: 'Silvery sprigs that fill gaps and add movement.',
    traits: ['Texture', 'Scented', 'Long lasting'],
    build: (_v, q, s) => buildFoliage(q, s ?? 17), frame: { dist: 3.6, y: 0.6 },
    hotspots: [],
  },
}

export const SPECIES_LIST: Species[] = ['lily', 'rose', 'peony', 'tulip', 'orchid', 'hydrangea', 'anemone', 'wildflower']
