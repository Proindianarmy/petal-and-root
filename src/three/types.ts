import type { LineData, PointData } from './core'

export interface FlowerGeom {
  name: string
  points: PointData
  lines?: LineData
  /** rough extents in local units, flower axis is +Y */
  radius: number
  height: number
}

export type Species =
  | 'lily'
  | 'rose'
  | 'peony'
  | 'tulip'
  | 'orchid'
  | 'hydrangea'
  | 'anemone'
  | 'wildflower'
  | 'peacelily'
  | 'foliage'

export interface VariantInfo {
  id: number
  name: string
  swatch: string
}
