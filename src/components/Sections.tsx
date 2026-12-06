import { useState } from 'react'
import { articles, collections, testimonials } from '../data/products'
import { scrollToId, ui, useUI } from '../store/ui'
import type { InfoKey } from '../store/ui'
import { Arrow } from './Icons'
import { Modal } from './Modal'
import { ProductArt } from './ProductArt'

export function Collections() {
  return (
    <section id="collections" className="sec tone-light2 cols" data-tone="light" aria-labelledby="co-h">
      <div className="wrap">
        <div className="sechead split">
          <div><p className="eyebrow">Seasonal collections</p><h2 id="co-h" className="h2" style={{ marginTop: 22 }}>Five ways to<br />see the <em className="it">season</em></h2></div>
          <p className="lede">Each collection is a point of view. Open one to see only the arrangements that belong to it.</p>
        </div>
        <ul className="cols__list">
          {collections.map((c, i) => (
            <li key={c.id} className={`col col--${i + 1}`} style={{ background: c.bg, color: c.fg, ['--ac' as string]: c.accent, ['--cbg' as string]: c.bg }}>
              <ProductArt src={c.img} bg={c.bg} alt="" label="" className="col__art" />
              <div className="col__txt">
                <span className="col__n serif">0{i + 1}</span>
                <h3 className="serif">{c.name}</h3>
                <p className="col__line">{c.line}</p>
                <p className="col__body">{c.body}</p>
                <button className="btn btn--ghost btn--sm" onClick={() => { ui.setCollection(c.id); scrollToId('shop') }}>Shop this edit <Arrow /></button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function Story() {
  return (
    <section id="story" className="sec tone-light story" data-tone="light" aria-labelledby="st-h">
      <div className="wrap st">
        <div>
          <p className="eyebrow">Our story</p>
          <h2 id="st-h" className="h2" style={{ margin: '22px 0 0' }}>Grown with care.<br />Chosen with <em className="it">heart.</em></h2>
        </div>
        <div className="st__txt">
          <p className="st__lead serif">We are a small botanical garden shop in Agra. We buy what is in season, say no to what is not, and arrange every order by hand.</p>
          <p>Petal &amp; Root began with one idea: flowers should arrive looking the way they looked when they were picked. So we work with fewer growers, order less, and keep stems in water from the moment they reach us.</p>
          <p>Every arrangement comes with a care card, because a flower you know how to look after lasts longer, and gives more.</p>
          <ul className="st__facts">
            <li><b className="serif">Tue to Sun</b><span>Open 10am to 7pm</span></li>
            <li><b className="serif">By hand</b><span>Tied and arranged in the shop</span></li>
            <li><b className="serif">In season</b><span>We tell you honestly when something is not</span></li>
          </ul>
          <button className="btn btn--forest" onClick={() => ui.info('contact')}>Visit or write to us <Arrow /></button>
        </div>
      </div>
      <div className="wrap quotes">
        <p className="quotes__flag">Sample reviews. Written as placeholders for this demo, not from real customers.</p>
        <ul>{testimonials.map((t) => (<li key={t.name}><p className="serif">“{t.text}”</p><p className="muted">{t.name}, {t.place}</p></li>))}</ul>
      </div>
    </section>
  )
}

export function Journal() {
  return (
    <section id="journal" className="sec tone-dark journal" data-tone="dark" aria-labelledby="jn-h">
      <div className="wrap">
        <div className="sechead split">
          <div><p className="eyebrow">The botanical journal</p><h2 id="jn-h" className="h2" style={{ marginTop: 22 }}>Notes from<br />the <em className="it">workbench</em></h2></div>
          <p className="lede">Short, practical guides to choosing, caring for and arranging flowers.</p>
        </div>
        <ul className="jn">
          {articles.map((a, i) => (
            <li key={a.id} className={`jn__i jn__i--${i + 1}`}>
              <button onClick={() => ui.openArticle(a.id)} aria-label={`Read: ${a.title}`}>
                <ProductArt src={a.img} bg="#1a2b21" alt="" label={a.kicker} className="jn__art" />
                <span className="eyebrow">{a.kicker} · {a.minutes} min</span>
                <span className="serif jn__t">{a.title}</span>
                <span className="linkbtn">Read</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function ArticleModal() {
  const u = useUI()
  const a = articles.find((x) => x.id === u.article)
  const idx = a ? articles.indexOf(a) : 0
  const next = articles[(idx + 1) % articles.length]
  return (
    <Modal open={!!a} onClose={() => ui.openArticle(null)} label={a?.title ?? 'Article'} className="am">
      {a && (
        <article>
          <ProductArt src={a.img} bg="#1a2b21" alt="" label={a.kicker} className="am__art" />
          <p className="eyebrow">{a.kicker} · {a.minutes} min read</p>
          <h2 className="h2">{a.title}</h2>
          {a.body.map((p, i) => <p key={i} className={i === 0 ? 'am__lead' : ''}>{p}</p>)}
          <button className="linkbtn" onClick={() => ui.openArticle(next.id)}>Next: {next.title}</button>
        </article>
      )}
    </Modal>
  )
}

export function Newsletter() {
  const [email, setEmail] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setErr('Please enter a valid email, like name@example.com.'); return }
    setErr(''); setDone(true)
  }
  return (
    <section id="newsletter" className="sec tone-light news" data-tone="light" aria-labelledby="nl-h">
      <div className="wrap nl">
        <div><p className="eyebrow">The Petal Letter</p><h2 id="nl-h" className="h2" style={{ marginTop: 22 }}>What is in<br />bloom, <em className="it">monthly</em></h2></div>
        {done ? (
          <div className="nl__ok" role="status"><p className="serif">Thank you. You are on the list.</p><p className="muted">This is a demo, so nothing was stored or sent.</p></div>
        ) : (
          <form onSubmit={submit} noValidate className="nl__f">
            <p className="lede">One short email a month about what is in season, with care tips and the occasional early look.</p>
            <div className={`fld ${err ? 'bad' : ''}`}>
              <label htmlFor="nl-email">Email address</label>
              <div className="nl__row">
                <input id="nl-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); if (err) setErr('') }} aria-invalid={!!err} aria-describedby={err ? 'nl-err' : undefined} placeholder="you@example.com" />
                <button className="btn btn--forest" type="submit">Subscribe</button>
              </div>
              {err && <p className="fld__err" id="nl-err" role="alert">{err}</p>}
            </div>
          </form>
        )}
      </div>
    </section>
  )
}

const INFO: Record<InfoKey, { t: string; b: string[] }> = {
  delivery: { t: 'Delivery', b: ['This is a demo shop, so nothing is delivered.', 'In the story we deliver in Agra, Tuesday to Sunday. Orders above ₹2,000 ship free, and smaller ones carry a ₹150 fee.'] },
  returns: { t: 'Care & returns', b: ['Demo text. A real shop would promise a replacement for any arrangement that arrives damaged, reported within a day.', 'Every arrangement includes a care card.'] },
  privacy: { t: 'Privacy', b: ['This demo stores your bag and favourites in your own browser only. Nothing is sent to a server, and the newsletter and checkout forms do not transmit anything.'] },
  terms: { t: 'Terms', b: ['Petal & Root is a fictional shop made as a design and engineering demonstration. Products, prices and reviews are samples. No payments are taken.'] },
  care: { t: 'Care guides', b: ['Read our journal for guides to lilies, roses, indoor plants, seasons and home arrangements.'] },
  contact: { t: 'Visit or write', b: ['Agra, Uttar Pradesh, India', 'Open Tuesday to Sunday, 10am to 7pm. Closed Mondays.', 'hello@petalandroot.example (an example address)'] },
}
export function InfoModal() {
  const u = useUI()
  const i = u.info ? INFO[u.info] : null
  return (
    <Modal open={!!i} onClose={() => ui.info(null)} label={i?.t ?? 'Info'} className="im">
      {i && (<div><h2 className="h2">{i.t}</h2>{i.b.map((x, k) => <p key={k}>{x}</p>)}{u.info === 'care' && <button className="btn btn--forest" onClick={() => { ui.info(null); setTimeout(() => scrollToId('journal'), 100) }}>Open the journal</button>}</div>)}
    </Modal>
  )
}

export function Footer() {
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); scrollToId(id) }
  return (
    <footer className="ftr tone-dark" data-tone="dark">
      <div className="wrap">
        <p className="ftr__big serif">PETAL <i>&amp;</i> ROOT</p>
        <p className="ftr__tag serif">Bring a little more life into your world.</p>
        <div className="ftr__cols">
          <nav aria-label="Shop"><h3 className="eyebrow">Shop</h3><a href="#shop" onClick={go('shop')}>All arrangements</a><a href="#collections" onClick={go('collections')}>Collections</a><a href="#builder" onClick={go('builder')}>Build a bouquet</a><a href="#finder" onClick={go('finder')}>Flower finder</a></nav>
          <nav aria-label="Discover"><h3 className="eyebrow">Discover</h3><a href="#explore" onClick={go('explore')}>Find your bloom</a><a href="#journal" onClick={go('journal')}>Journal</a><a href="#story" onClick={go('story')}>Our story</a><button onClick={() => ui.info('care')}>Care guides</button></nav>
          <nav aria-label="Help"><h3 className="eyebrow">Help</h3><button onClick={() => ui.info('delivery')}>Delivery</button><button onClick={() => ui.info('returns')}>Care &amp; returns</button><button onClick={() => ui.info('contact')}>Contact</button></nav>
          <div><h3 className="eyebrow">Visit</h3><p>Agra, Uttar Pradesh<br />Tue to Sun · 10am to 7pm</p><p><a href="mailto:hello@petalandroot.example">hello@petalandroot.example</a></p></div>
        </div>
        <div className="ftr__base">
          <p>© 2026 Petal &amp; Root. A fictional shop made as a demonstration: no real products are sold and no payments are taken.</p>
          <p><button onClick={() => ui.info('privacy')}>Privacy</button> · <button onClick={() => ui.info('terms')}>Terms</button></p>
        </div>
      </div>
    </footer>
  )
}
