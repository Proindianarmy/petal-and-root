import { useMemo, useState } from 'react'
import { products, rupee, collections } from '../data/products'
import type { Category, Product } from '../data/products'
import { cart, useCart } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { Heart, Plus, Search } from './Icons'
import { ProductArt } from './ProductArt'

export const COLLECTION_ITEMS: Record<string, string[]> = {
  spring: ['sunset-tulips', 'anemone-mix', 'blush-peony'],
  romance: ['crimson-lily', 'garden-roses'],
  serene: ['blush-peony', 'white-orchid', 'garden-roses', 'peace-lily'],
  wild: ['anemone-mix', 'sunset-tulips', 'blue-hydrangea'],
  gift: ['white-orchid', 'peace-lily', 'crimson-lily'],
}

const CATS: ('All' | Category)[] = ['All', 'Bouquets', 'Arrangements', 'Plants', 'Seasonal']
type Sort = 'featured' | 'low' | 'high' | 'new' | 'az'

export function ProductCard({ p, idx = 0 }: { p: Product; idx?: number }) {
  const c = useCart()
  const fav = c.favs.includes(p.id)
  const inBag = c.lines.find((l) => l.key === p.id)?.qty ?? 0
  const [just, setJust] = useState(false)
  const add = () => { cart.add(p); setJust(true); setTimeout(() => setJust(false), 1400) }
  return (
    <article className="card" style={{ ['--i' as string]: idx }}>
      <div className="card__media">
        <button className="card__open" onClick={() => ui.openProduct(p.id)} aria-label={`View details: ${p.name}`}>
          <ProductArt src={p.img} bg={p.bg} alt={`${p.name}. ${p.blurb}`} label={p.name} />
        </button>
        <button className={`card__fav ${fav ? 'on' : ''}`} onClick={() => cart.toggleFav(p.id)} aria-pressed={fav} aria-label={fav ? `Remove ${p.name} from favourites` : `Add ${p.name} to favourites`}><Heart on={fav} /></button>
        <div className="card__tags">{p.tags.map((t) => <span key={t}>{t}</span>)}</div>
        <button className="card__quick" onClick={add} aria-label={`Quick add ${p.name} to bag`}>
          <Plus /><span>{just ? 'Added' : inBag ? `In bag (${inBag}) · add` : 'Quick add'}</span>
        </button>
      </div>
      <div className="card__body">
        <div>
          <h3 className="serif card__name"><button onClick={() => ui.openProduct(p.id)}>{p.name}</button></h3>
          <p className="card__blurb">{p.blurb}</p>
        </div>
        <p className="card__price">{rupee(p.price)}</p>
      </div>
    </article>
  )
}

export function Shop() {
  const u = useUI()
  const c = useCart()
  const [cat, setCat] = useState<'All' | Category>('All')
  const [sort, setSort] = useState<Sort>('featured')
  const q = u.query
  const col = u.collection

  const list = useMemo(() => {
    let l = products.filter((p) => cat === 'All' || p.category === cat)
    if (col === '__favs') l = l.filter((p) => c.favs.includes(p.id))
    else if (col) l = l.filter((p) => COLLECTION_ITEMS[col]?.includes(p.id))
    const s = q.trim().toLowerCase()
    if (s) l = l.filter((p) => [p.name, p.blurb, p.species, p.category, ...p.tags, ...p.occasions].join(' ').toLowerCase().includes(s))
    const o = [...l]
    if (sort === 'low') o.sort((a, b) => a.price - b.price)
    else if (sort === 'high') o.sort((a, b) => b.price - a.price)
    else if (sort === 'new') o.sort((a, b) => b.added - a.added)
    else if (sort === 'az') o.sort((a, b) => a.name.localeCompare(b.name))
    return o
  }, [cat, sort, q, col, c.favs])

  const colName = col === '__favs' ? 'Your favourites' : collections.find((x) => x.id === col)?.name
  const reset = () => { setCat('All'); setSort('featured'); ui.setQuery(''); ui.setCollection(null) }
  const dirty = cat !== 'All' || sort !== 'featured' || q || col

  return (
    <section id="shop" className="sec tone-light shop" data-tone="light" aria-labelledby="shop-h">
      <div className="wrap">
        <div className="sechead split">
          <div>
            <p className="eyebrow">The collection</p>
            <h2 id="shop-h" className="h2" style={{ marginTop: 22 }}>Fresh from<br />the <em className="it">garden</em></h2>
          </div>
          <p className="lede">Eight arrangements, bouquets and plants. Each is made to order in Agra and arrives with a care card.</p>
        </div>

        <div className="filters" role="search">
          <div className="chips" role="group" aria-label="Category">
            {CATS.map((k) => (
              <button key={k} className={`chip ${cat === k ? 'on' : ''}`} aria-pressed={cat === k} onClick={() => setCat(k)}>{k}</button>
            ))}
          </div>
          <label className="search">
            <Search /><span className="sr">Search flowers</span>
            <input type="search" value={q} onChange={(e) => ui.setQuery(e.target.value)} placeholder="Search: peony, birthday, scented…" />
          </label>
          <label className="sortsel"><span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="featured">Featured</option>
              <option value="new">Newest</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="az">Name: A to Z</option>
            </select>
          </label>
        </div>
        <div className="filters__meta" aria-live="polite">
          <span>{list.length} {list.length === 1 ? 'arrangement' : 'arrangements'}{colName ? <> in <b>{colName}</b></> : null}</span>
          {dirty ? <button className="linkbtn" onClick={reset}>Clear filters</button> : null}
        </div>

        {list.length ? (
          <div className="grid">{list.map((p, i) => <ProductCard key={p.id} p={p} idx={i} />)}</div>
        ) : (
          <div className="empty">
            <p className="serif">Nothing matches that yet.</p>
            <p className="muted">{col === '__favs' ? 'Tap the heart on any arrangement to keep it here.' : 'Try a broader search, or tell us what you need and we will find it.'}</p>
            <button className="btn btn--forest" onClick={reset}>Show everything</button>
          </div>
        )}
      </div>
    </section>
  )
}
