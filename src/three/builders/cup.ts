import type { SurfaceFn } from '../core'
import { clamp, smoothstep } from '../core'

/**
 * Petal wrapped around the flower axis like a cup (roses, peonies, tulips).
 *   u: base -> rim, v: across the petal (as an azimuth sweep)
 */
export interface CupSpec {
  az: number
  baseR: number
  rimR: number
  y0: number
  h: number
  span: number
  curve: number // radial easing exponent
  lift: number // height easing exponent (<1 rises quickly)
  roll: number // outward curl of the rim
  ruffle: number
  ruffleFreq: number
  roundPow: number // top roundness
  hump?: number // extra bulge in the middle (tulip)
  tip?: number // pointed tip factor (tulip)
  ridge?: number
  close?: number // inward curl of the upper petal (cups the bloom)
  seed: number
}

export function cupSurface(s: CupSpec): SurfaceFn {
  const ph = s.seed * 2.399
  return (u, v, o) => {
    const uu = clamp(u, 0.0001, 1)
    let sp = s.span * (0.28 + 0.72 * Math.sqrt(uu)) * Math.sqrt(Math.max(0.0001, 1 - Math.pow(uu, s.roundPow)))
    if (s.tip) sp *= 1 - s.tip * Math.pow(uu, 3)
    const psi = s.az + v * sp
    let r = s.baseR + (s.rimR - s.baseR) * Math.pow(uu, s.curve)
    if (s.hump) r += s.hump * Math.pow(Math.sin(Math.PI * Math.min(1, uu * 0.95)), 0.9)
    let y = s.y0 + s.h * (1 - Math.pow(1 - uu, 1 / Math.max(0.2, s.lift)))
    if (s.close) r -= s.close * s.rimR * smoothstep(0.35, 1, uu) * Math.sin(Math.PI * 0.5 * smoothstep(0.35, 1, uu))
    const rimW = smoothstep(0.78, 1, uu)
    r += s.roll * rimW * rimW
    y -= s.roll * 0.65 * rimW * rimW
    if (s.ruffle) {
      const e = smoothstep(0.55, 1, uu) * (0.35 + 0.65 * Math.abs(v))
      r += s.ruffle * e * Math.sin(v * s.ruffleFreq + ph + uu * 3)
      y += s.ruffle * 0.6 * e * Math.sin(v * s.ruffleFreq * 1.7 + ph * 1.3)
    }
    if (s.ridge) r += s.ridge * Math.exp(-(v * v) / 0.05) * Math.sin(Math.PI * uu)
    o[0] = r * Math.cos(psi)
    o[1] = y
    o[2] = r * Math.sin(psi)
  }
}

/**
 * Rose / peony petal: leaves the receptacle, swells outward, then either curls
 * inward (bud and cup petals) or reflexes outward (guard petals).
 */
export interface RoseSpec {
  az: number
  R: number // maximum radius
  H: number // height of the rim
  span: number // angular half-width in radians
  close: number // 0..1 inward curl of the upper petal
  flare: number // outward reflex at the rim
  ruffle: number
  ruffleFreq: number
  swirl: number
  y0?: number
  seed: number
}

export function roseSurface(s: RoseSpec): SurfaceFn {
  const ph = s.seed * 2.399
  return (u, v, o) => {
    const uu = clamp(u, 0.0001, 1)
    const e = Math.sin(Math.PI * 0.5 * Math.pow(uu, 0.62))
    const c = Math.pow(smoothstep(0.42, 1, uu), 1.25)
    const f = Math.pow(smoothstep(0.7, 1, uu), 2)
    let r = 0.035 * (1 - uu) + s.R * e * (1 - s.close * c) + s.flare * f
    let y = (s.y0 ?? 0) + s.H * Math.pow(uu, 0.9) - s.flare * 0.7 * f
    const sp = s.span * (0.3 + 0.7 * Math.sqrt(uu)) * Math.sqrt(Math.max(0.0001, 1 - Math.pow(uu, 7)))
    const psi = s.az + v * sp + s.swirl * uu * v
    if (s.ruffle) {
      const edge = smoothstep(0.5, 1, uu) * (0.3 + 0.7 * Math.abs(v))
      r += s.ruffle * edge * Math.sin(v * s.ruffleFreq + ph + uu * 4)
      y += s.ruffle * 0.8 * edge * Math.sin(v * s.ruffleFreq * 1.6 + ph * 1.7 + uu * 2)
    }
    o[0] = r * Math.cos(psi)
    o[1] = y
    o[2] = r * Math.sin(psi)
  }
}
