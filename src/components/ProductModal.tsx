import { useEffect, useState } from 'react'
import { products, rupee } from '../data/products'
import { cart, useCart } from '../store/cart'
import { ui, useUI } from '../store/ui'
import { Heart, Minus, Plus } from './Icons'
import { Modal } from './Modal'
import { ProductArt } from './ProductArt'
import { SPECIES } from '../three/builders'

export function ProductModal() {
  const u = useUI()
  const c = useCart()
  const p = products.find((x) => x.id === u.product)
  const [qty, setQty] = useState(1)
  useEffect(() => { setQty(1) }, [u.product])
  const close = () => ui.openProduct(null)
  const fav = p ? c.favs.includes(p.id) : false
  const related = p ? products.filter((x) => x.id !== p.id && x.occasions.some((o) => p.occasions.includes(o))).slice(0, 3) : []
  return (
    <Modal open={!!p} onClose={close} label={p ? `${p.name}, details` : 'Product'} className="pm">
      {p && (
        <div className="pm__grid">
          <div className="pm__media">
            <ProductArt src={p.img} bg={p.bg} alt={`${p.name}. ${p.blurb}`} label={p.name} />
            <button className="btn btn--ghost btn--sm pm__3d" onClick={() => { close(); setTimeout(() => ui.explore(p.species, p.variant), 80) }}>View the {SPECIES[p.species].name.toLowerCase()} in 3D</button>
          </div>
          <div className="pm__info">
            <p className="eyebrow">{p.category} · {p.style}</p>
            <h2 className="h2 pm__title">{p.name}</h2>
            <p className="pm__price serif">{rupee(p.price)}</p>
            <p className="pm__long">{p.long}</p>
            <dl className="pm__facts">
              <div><dt>Good for</dt><dd>{p.occasions.join(', ')}</dd></div>
              <div><dt>Character</dt><dd>{p.tags.join(', ')}</dd></div>
              <div><dt>Care</dt><dd>{p.care}</dd></div>
              <div><dt>Delivery</dt><dd>Made to order in Agra. Choose your date at checkout.</dd></div>
            </dl>
            <div className="pm__buy">
              <div className="qty" role="group" aria-label="Quantity">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><Minus /></button>
                <output aria-live="polite">{qty}</output>
                <button onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="Increase quantity"><Plus /></button>
              </div>
              <button className="btn btn--forest pm__add" onClick={() => { cart.add(p, qty); close() }}>Add to bag · {rupee(p.price * qty)}</button>
              <button className={`iconbtn pm__fav ${fav ? 'on' : ''}`} onClick={() => cart.toggleFav(p.id)} aria-pressed={fav} aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}><Heart on={fav} /></button>
            </div>
          </div>
          {related.length > 0 && (
            <div className="pm__rel">
              <h3 className="eyebrow">You may also like</h3>
              <ul>
                {related.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => ui.openProduct(r.id)}>
                      <ProductArt src={r.img} bg={r.bg} alt="" label={r.name} />
                      <span className="serif">{r.name}</span><span>{rupee(r.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
