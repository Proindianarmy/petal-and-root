/** tiny, dependency-free helpers so the page can decide what to load before three.js arrives */
export type Tier = 'ultra' | 'high' | 'medium' | 'low'
const NAMES: Tier[] = ['ultra', 'high', 'medium', 'low']

export function detectTier(): Tier {
  const q = new URLSearchParams(location.search).get('tier') as Tier | null
  if (q && NAMES.includes(q)) return q
  const coarse = matchMedia('(pointer: coarse)').matches
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const w = Math.min(innerWidth, innerHeight)
  if (coarse || w < 520) return mem <= 3 || cores <= 4 ? 'low' : 'medium'
  if (innerWidth < 1000) return 'medium'
  return 'high'
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
