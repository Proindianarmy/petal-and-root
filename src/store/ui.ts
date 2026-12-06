import { useSyncExternalStore } from 'react'
import type { Species } from '../three/types'

export type InfoKey = 'delivery' | 'returns' | 'privacy' | 'terms' | 'care' | 'contact'

interface UI {
  product: string | null
  article: string | null
  checkout: boolean
  menu: boolean
  info: InfoKey | null
  collection: string | null
  explore: { species: Species; variant: number; n: number } | null
  query: string
}

let state: UI = { product: null, article: null, checkout: false, menu: false, info: null, collection: null, explore: null, query: '' }
const subs = new Set<() => void>()
const set = (p: Partial<UI>) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}

export const ui = {
  openProduct: (id: string | null) => set({ product: id }),
  openArticle: (id: string | null) => set({ article: id }),
  openCheckout: (o: boolean) => set({ checkout: o }),
  menu: (o: boolean) => set({ menu: o }),
  info: (k: InfoKey | null) => set({ info: k }),
  setCollection: (c: string | null) => set({ collection: c }),
  setQuery: (q: string) => set({ query: q }),
  /** open the 3D explorer on a species */
  explore: (species: Species, variant = 0) => {
    set({ explore: { species, variant, n: (state.explore?.n ?? 0) + 1 } })
    scrollToId('explore')
  },
}

export function useUI() {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f) },
    () => state,
  )
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const y = el.getBoundingClientRect().top + scrollY - 0
  const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number, o?: object) => void } }).__lenis
  if (lenis && !reduce) lenis.scrollTo(y, { duration: 1.4 })
  else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
  el.setAttribute('tabindex', '-1')
  setTimeout(() => (el as HTMLElement).focus({ preventScroll: true }), reduce ? 0 : 700)
}
