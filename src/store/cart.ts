import { useSyncExternalStore } from 'react'
import type { Product } from '../data/products'
import { products } from '../data/products'

export interface CartLine {
  key: string
  name: string
  price: number
  qty: number
  img: string
  bg: string
  note?: string
}

interface State {
  lines: CartLine[]
  favs: string[]
  open: boolean
}

const KEY = 'petal-and-root:v1'
let state: State = { lines: [], favs: [], open: false }
try {
  const raw = localStorage.getItem(KEY)
  if (raw) {
    const p = JSON.parse(raw)
    state = { lines: Array.isArray(p.lines) ? p.lines : [], favs: Array.isArray(p.favs) ? p.favs : [], open: false }
  }
} catch { /* storage unavailable */ }

const subs = new Set<() => void>()
function set(next: Partial<State>) {
  state = { ...state, ...next }
  try { localStorage.setItem(KEY, JSON.stringify({ lines: state.lines, favs: state.favs })) } catch { /* ignore */ }
  subs.forEach((f) => f())
}

export const cart = {
  add(p: Product, qty = 1) {
    const i = state.lines.findIndex((l) => l.key === p.id)
    const lines = [...state.lines]
    if (i >= 0) lines[i] = { ...lines[i], qty: lines[i].qty + qty }
    else lines.push({ key: p.id, name: p.name, price: p.price, qty, img: p.img, bg: p.bg })
    set({ lines, open: true })
  },
  addCustom(line: CartLine) {
    const i = state.lines.findIndex((l) => l.key === line.key)
    const lines = [...state.lines]
    if (i >= 0) lines[i] = { ...lines[i], qty: lines[i].qty + line.qty }
    else lines.push(line)
    set({ lines, open: true })
  },
  setQty(key: string, qty: number) {
    if (qty <= 0) return cart.remove(key)
    set({ lines: state.lines.map((l) => (l.key === key ? { ...l, qty: Math.min(99, qty) } : l)) })
  },
  remove(key: string) {
    set({ lines: state.lines.filter((l) => l.key !== key) })
  },
  clear() {
    set({ lines: [] })
  },
  toggleFav(id: string) {
    set({ favs: state.favs.includes(id) ? state.favs.filter((f) => f !== id) : [...state.favs, id] })
  },
  open(o: boolean) {
    set({ open: o })
  },
}

export function useCart() {
  const s = useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f) },
    () => state,
  )
  const count = s.lines.reduce((a, l) => a + l.qty, 0)
  const subtotal = s.lines.reduce((a, l) => a + l.qty * l.price, 0)
  return { ...s, count, subtotal }
}

export const productById = (id: string) => products.find((p) => p.id === id)
