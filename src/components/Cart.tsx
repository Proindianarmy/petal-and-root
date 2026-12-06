import { useState } from 'react'
import { rupee } from '../data/products'
import { cart, useCart } from '../store/cart'
import { scrollToId, ui, useUI } from '../store/ui'
import { Minus, Plus, Close } from './Icons'
import { Modal } from './Modal'
import { ProductArt } from './ProductArt'

export const deliveryFee = (sub: number) => (sub === 0 || sub >= 2000 ? 0 : 150)

export function CartDrawer() {
  const c = useCart()
  const close = () => cart.open(false)
  const fee = deliveryFee(c.subtotal)
  return (
    <Modal open={c.open} onClose={close} label="Shopping bag" side="right" className="drawer">
      <div className="drawer__in">
        <div className="drawer__h">
          <h2 className="serif">Your bag <span className="muted">({c.count})</span></h2>
        </div>
        {c.lines.length === 0 ? (
          <div className="drawer__empty">
            <p className="serif">Your bag is empty.</p>
            <p className="muted">Nothing here yet. Something in bloom will fix that.</p>
            <button className="btn btn--forest" onClick={() => { close(); setTimeout(() => scrollToId('shop'), 80) }}>Browse the collection</button>
          </div>
        ) : (
          <>
            <ul className="lines">
              {c.lines.map((l) => (
                <li key={l.key} className="line">
                  <ProductArt src={l.img} bg={l.bg} alt="" label={l.name} className="line__img" />
                  <div className="line__info">
                    <p className="serif line__name">{l.name}</p>
                    {l.note && <p className="line__note">{l.note}</p>}
                    <div className="line__row">
                      <div className="qty qty--sm" role="group" aria-label={`Quantity for ${l.name}`}>
                        <button onClick={() => cart.setQty(l.key, l.qty - 1)} aria-label={`Decrease ${l.name}`}><Minus /></button>
                        <output>{l.qty}</output>
                        <button onClick={() => cart.setQty(l.key, l.qty + 1)} aria-label={`Increase ${l.name}`}><Plus /></button>
                      </div>
                      <button className="linkbtn" onClick={() => cart.remove(l.key)} aria-label={`Remove ${l.name}`}>Remove</button>
                    </div>
                  </div>
                  <p className="line__price">{rupee(l.price * l.qty)}</p>
                </li>
              ))}
            </ul>
            <footer className="drawer__f">
              <div className="sum"><span>Subtotal</span><span>{rupee(c.subtotal)}</span></div>
              <div className="sum muted"><span>Delivery in Agra</span><span>{fee === 0 ? 'Free' : rupee(fee)}</span></div>
              {fee > 0 && <p className="drawer__note">Add {rupee(2000 - c.subtotal)} more for free delivery.</p>}
              <button className="btn btn--forest drawer__go" onClick={() => { close(); setTimeout(() => ui.openCheckout(true), 80) }}>Checkout · {rupee(c.subtotal + fee)}</button>
              <button className="linkbtn drawer__clear" onClick={() => cart.clear()}>Empty bag</button>
            </footer>
          </>
        )}
      </div>
    </Modal>
  )
}

/* ------------------------------ checkout ------------------------------ */

interface Form { name: string; email: string; phone: string; address: string; city: string; pin: string; date: string; message: string; pay: string }
const empty: Form = { name: '', email: '', phone: '', address: '', city: 'Agra', pin: '', date: '', message: '', pay: 'cod' }

function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export function validate(f: Form): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {}
  if (f.name.trim().length < 2) e.name = 'Please enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address, like name@example.com.'
  const ph = f.phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')
  if (!/^[6-9]\d{9}$/.test(ph)) e.phone = 'Enter a 10-digit Indian mobile number.'
  if (f.address.trim().length < 8) e.address = 'Add the street address, with a landmark if you can.'
  if (f.city.trim().length < 2) e.city = 'Please enter the city.'
  if (!/^\d{6}$/.test(f.pin.trim())) e.pin = 'PIN codes have six digits.'
  if (!f.date) e.date = 'Choose a delivery date.'
  else if (f.date < tomorrow()) e.date = 'Pick a date from tomorrow onwards.'
  else if (new Date(f.date + 'T12:00:00').getDay() === 1) e.date = 'We are closed on Mondays. Please choose another day.'
  if (f.message.length > 200) e.message = 'Keep the note under 200 characters.'
  return e
}

export function Checkout() {
  const u = useUI()
  const c = useCart()
  const [f, setF] = useState<Form>(empty)
  const [err, setErr] = useState<Partial<Record<keyof Form, string>>>({})
  const [touched, setTouched] = useState<Partial<Record<keyof Form, boolean>>>({})
  const [done, setDone] = useState<{ no: string; total: number; date: string; n: number } | null>(null)
  const fee = deliveryFee(c.subtotal)
  const close = () => { ui.openCheckout(false); if (done) setTimeout(() => { setDone(null); setF(empty); setErr({}); setTouched({}) }, 300) }
  const upd = (k: keyof Form, v: string) => {
    const n = { ...f, [k]: v }
    setF(n)
    if (touched[k]) setErr(validate(n))
  }
  const blur = (k: keyof Form) => { setTouched((t) => ({ ...t, [k]: true })); setErr(validate(f)) }
  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const e = validate(f)
    setErr(e)
    setTouched({ name: true, email: true, phone: true, address: true, city: true, pin: true, date: true, message: true })
    const first = Object.keys(e)[0]
    if (first) { document.getElementById('co-' + first)?.focus(); return }
    const no = 'DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase()
    setDone({ no, total: c.subtotal + fee, date: f.date, n: c.count })
    cart.clear()
  }
  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`fld ${err[k] && touched[k] ? 'bad' : ''}`}>
      <label htmlFor={'co-' + k}>{label}</label>
      <input id={'co-' + k} value={f[k]} onChange={(e) => upd(k, e.target.value)} onBlur={() => blur(k)} aria-invalid={!!(err[k] && touched[k])} aria-describedby={err[k] && touched[k] ? 'er-' + k : undefined} {...props} />
      {err[k] && touched[k] && <p className="fld__err" id={'er-' + k} role="alert">{err[k]}</p>}
    </div>
  )

  return (
    <Modal open={u.checkout} onClose={close} label="Checkout" className="co">
      {done ? (
        <div className="co__done">
          <p className="demo-badge">Demo order · nothing was charged or sent</p>
          <h2 className="h2">Thank you<em className="it">.</em></h2>
          <p className="lede">This is a demonstration of the checkout. Petal &amp; Root is a fictional shop, so no flowers are on their way and no payment was taken.</p>
          <dl className="pm__facts">
            <div><dt>Demo reference</dt><dd>{done.no}</dd></div>
            <div><dt>Items</dt><dd>{done.n}</dd></div>
            <div><dt>Total shown</dt><dd>{rupee(done.total)}</dd></div>
            <div><dt>Requested date</dt><dd>{new Date(done.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</dd></div>
          </dl>
          <button className="btn btn--forest" onClick={() => { close(); setTimeout(() => scrollToId('shop'), 100) }}>Back to the collection</button>
        </div>
      ) : c.lines.length === 0 ? (
        <div className="co__done"><h2 className="h2">Your bag is empty</h2><p className="lede">Add something first, then come back to check out.</p><button className="btn btn--forest" onClick={() => { close(); setTimeout(() => scrollToId('shop'), 100) }}>Browse the collection</button></div>
      ) : (
        <form className="co__grid" onSubmit={submit} noValidate>
          <div className="co__form">
            <p className="demo-badge">Demo checkout · no payment is taken</p>
            <h2 className="h2">Delivery details</h2>
            <div className="co__row">{field('name', 'Full name', { autoComplete: 'name', 'data-autofocus': true } as React.InputHTMLAttributes<HTMLInputElement>)}{field('phone', 'Mobile number', { autoComplete: 'tel', inputMode: 'tel', placeholder: '98xxxxxxxx' })}</div>
            {field('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email' })}
            {field('address', 'Street address', { autoComplete: 'street-address' })}
            <div className="co__row">{field('city', 'City', { autoComplete: 'address-level2' })}{field('pin', 'PIN code', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}</div>
            {field('date', 'Delivery date', { type: 'date', min: tomorrow() })}
            <div className={`fld ${err.message && touched.message ? 'bad' : ''}`}>
              <label htmlFor="co-message">Gift note <span className="muted">(optional, {f.message.length}/200)</span></label>
              <textarea id="co-message" rows={3} value={f.message} onChange={(e) => upd('message', e.target.value)} onBlur={() => blur('message')} />
              {err.message && touched.message && <p className="fld__err" role="alert">{err.message}</p>}
            </div>
            <fieldset className="pay">
              <legend>Payment (demo)</legend>
              {[['cod', 'Pay on delivery'], ['upi', 'UPI'], ['card', 'Card']].map(([v, l]) => (
                <label key={v} className={f.pay === v ? 'on' : ''}><input type="radio" name="pay" value={v} checked={f.pay === v} onChange={() => upd('pay', v)} />{l}</label>
              ))}
              <p className="muted pay__n">Nothing is collected. No card or UPI details are asked for.</p>
            </fieldset>
          </div>
          <aside className="co__sum" aria-label="Order summary">
            <h3 className="serif">Order summary</h3>
            <ul>
              {c.lines.map((l) => (
                <li key={l.key}><span>{l.qty} × {l.name}</span><span>{rupee(l.qty * l.price)}</span></li>
              ))}
            </ul>
            <div className="sum"><span>Subtotal</span><span>{rupee(c.subtotal)}</span></div>
            <div className="sum"><span>Delivery</span><span>{fee === 0 ? 'Free' : rupee(fee)}</span></div>
            <div className="sum sum--t"><span>Total</span><span>{rupee(c.subtotal + fee)}</span></div>
            <button type="submit" className="btn btn--forest co__place">Place demo order</button>
            <p className="muted co__fine">By placing this demo order you agree to nothing, because nothing is being sold.</p>
          </aside>
        </form>
      )}
    </Modal>
  )
}
export { Close }
