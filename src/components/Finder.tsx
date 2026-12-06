import { useMemo, useState } from 'react'
import { products, rupee } from '../data/products'
import type { Product } from '../data/products'
import { cart } from '../store/cart'
import { ui } from '../store/ui'
import { ProductArt } from './ProductArt'

const OCCASIONS = ['Birthday', 'Anniversary', 'Housewarming', 'Thank you', 'Get well', 'Sympathy', 'New baby', 'Romance']
const PALETTES: [string, string, string[]][] = [
  ['soft', 'Soft & pastel', ['soft', 'pastel']],
  ['deep', 'Deep & dramatic', ['deep', 'bold']],
  ['warm', 'Warm & bright', ['warm', 'bold']],
  ['cool', 'Cool & calm', ['cool']],
  ['white', 'White & green', ['white', 'green']],
]
const STYLES = ['Any', 'Bouquet', 'Arrangement', 'Potted plant']
const BUDGETS: [string, string, number, number][] = [['any', 'Any budget', 0, 1e9], ['u15', 'Under ₹1,500', 0, 1499], ['m', '₹1,500 to ₹2,000', 1500, 2000], ['o2', 'Over ₹2,000', 2001, 1e9]]

function score(p: Product, occ: string | null, pal: string | null, style: string, bud: string) {
  let s = 0
  const why: string[] = []
  if (occ && p.occasions.includes(occ)) { s += 3; why.push(`suits ${occ.toLowerCase()}`) }
  const pt = PALETTES.find((x) => x[0] === pal)?.[2]
  if (pt && p.palette.some((x) => pt.includes(x))) { s += 2; why.push('matches your palette') }
  if (style !== 'Any' && p.style === style) { s += 2; why.push(`a ${style.toLowerCase()}`) }
  const b = BUDGETS.find((x) => x[0] === bud)!
  if (p.price >= b[2] && p.price <= b[3]) { if (bud !== 'any') { s += 2; why.push('within budget') } } else s -= 4
  return { s, why }
}

export function Finder() {
  const [occ, setOcc] = useState<string | null>(null)
  const [pal, setPal] = useState<string | null>(null)
  const [style, setStyle] = useState('Any')
  const [bud, setBud] = useState('any')
  const [went, setWent] = useState(false)
  const res = useMemo(() => products.map((p) => ({ p, ...score(p, occ, pal, style, bud) })).sort((a, b) => b.s - a.s || a.p.price - b.p.price).filter((x) => x.s > 0).slice(0, 3), [occ, pal, style, bud])
  const any = occ || pal || style !== 'Any' || bud !== 'any'
  const Grp = ({ label, children }: { label: string; children: React.ReactNode }) => (<fieldset className="fd__g"><legend className="eyebrow">{label}</legend><div className="chips">{children}</div></fieldset>)
  return (
    <section id="finder" className="sec tone-forest finder" data-tone="dark" aria-labelledby="fd-h">
      <div className="wrap fd">
        <div>
          <p className="eyebrow">Flower finder</p>
          <h2 id="fd-h" className="h2" style={{ margin: '22px 0 24px' }}>Not sure<br />what to <em className="it">choose?</em></h2>
          <p className="lede">Tell us the occasion, the mood and the budget. We will suggest what fits.</p>
          <Grp label="Occasion">{OCCASIONS.map((o) => <button key={o} className={`chip chip--d ${occ === o ? 'on' : ''}`} aria-pressed={occ === o} onClick={() => { setOcc(occ === o ? null : o); setWent(true) }}>{o}</button>)}</Grp>
          <Grp label="Palette">{PALETTES.map(([id, n]) => <button key={id} className={`chip chip--d ${pal === id ? 'on' : ''}`} aria-pressed={pal === id} onClick={() => { setPal(pal === id ? null : id); setWent(true) }}>{n}</button>)}</Grp>
          <Grp label="Arrangement type">{STYLES.map((o) => <button key={o} className={`chip chip--d ${style === o ? 'on' : ''}`} aria-pressed={style === o} onClick={() => { setStyle(o); setWent(true) }}>{o}</button>)}</Grp>
          <Grp label="Budget">{BUDGETS.map(([id, n]) => <button key={id} className={`chip chip--d ${bud === id ? 'on' : ''}`} aria-pressed={bud === id} onClick={() => { setBud(id); setWent(true) }}>{n}</button>)}</Grp>
          {any && <button className="linkbtn" onClick={() => { setOcc(null); setPal(null); setStyle('Any'); setBud('any') }}>Start again</button>}
        </div>
        <div className="fd__res" aria-live="polite">
          {!went || !any ? (
            <div className="fd__idle"><p className="serif">Your matches will appear here.</p><p className="muted">Choose one or more options on the left.</p></div>
          ) : res.length === 0 ? (
            <div className="fd__idle"><p className="serif">Nothing fits all of that.</p><p className="muted">Try a wider budget or fewer choices. Or build something of your own below.</p><button className="btn btn--ghost btn--sm" onClick={() => document.getElementById('builder')?.scrollIntoView({ behavior: 'smooth' })}>Build a bouquet</button></div>
          ) : (
            <ol>
              {res.map((r, i) => (
                <li key={r.p.id} className="fd__item">
                  <span className="fd__rank serif">{i + 1}</span>
                  <ProductArt src={r.p.img} bg={r.p.bg} alt="" label={r.p.name} className="fd__art" />
                  <div>
                    <h3 className="serif">{r.p.name}</h3>
                    <p className="muted">{r.why.length ? r.why.join(' · ') : r.p.blurb}</p>
                    <p className="fd__p">{rupee(r.p.price)}</p>
                    <div className="fd__act"><button className="btn btn--ghost btn--sm" onClick={() => ui.openProduct(r.p.id)}>Details</button><button className="btn btn--solid btn--sm" onClick={() => cart.add(r.p)}>Add to bag</button></div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </section>
  )
}
