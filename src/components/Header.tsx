import { useEffect, useRef, useState } from 'react'
import { useCart, cart } from '../store/cart'
import { scrollToId, ui, useUI } from '../store/ui'
import { Bag, Heart, Menu } from './Icons'
import { Modal } from './Modal'

const NAV: [string, string][] = [
  ['shop', 'Shop'],
  ['collections', 'Collections'],
  ['explore', 'Find your bloom'],
  ['builder', 'Build a bouquet'],
  ['journal', 'Journal'],
  ['story', 'Our story'],
]

export function Header() {
  const c = useCart()
  const u = useUI()
  const [tone, setTone] = useState<'dark' | 'light'>('dark')
  const [solid, setSolid] = useState(false)
  const raf = useRef(0)
  useEffect(() => {
    const check = () => {
      raf.current = 0
      const y = 36
      let t: 'dark' | 'light' = 'dark'
      for (const el of document.querySelectorAll<HTMLElement>('[data-tone]')) {
        const r = el.getBoundingClientRect()
        if (r.top <= y && r.bottom > y) { t = (el.dataset.tone as 'dark' | 'light') ?? 'dark'; break }
      }
      setTone(t)
      setSolid(scrollY > 40)
    }
    const on = () => { if (!raf.current) raf.current = requestAnimationFrame(check) }
    check()
    addEventListener('scroll', on, { passive: true })
    addEventListener('resize', on)
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on) }
  }, [])
  const go = (id: string) => { ui.menu(false); setTimeout(() => scrollToId(id), 60) }
  return (
    <>
      <a className="skip" href="#shop" onClick={(e) => { e.preventDefault(); scrollToId('shop') }}>Skip to the shop</a>
      <header className={`hdr hdr--${tone} ${solid ? 'is-solid' : ''}`}>
        <div className="hdr__in">
          <a className="brand" href="#top" aria-label="Petal and Root, home" onClick={(e) => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) }}>
            <span className="serif">PETAL <i>&amp;</i> ROOT</span>
          </a>
          <nav className="nav" aria-label="Primary">
            {NAV.map(([id, l]) => (
              <a key={id} href={'#' + id} onClick={(e) => { e.preventDefault(); go(id) }}>{l}</a>
            ))}
          </nav>
          <div className="hdr__act">
            <button className="hbtn" onClick={() => { ui.setCollection('__favs'); go('shop') }} aria-label={`Favourites, ${c.favs.length}`}>
              <Heart on={c.favs.length > 0} /><span className="hbtn__n" aria-hidden>{c.favs.length || ''}</span>
            </button>
            <button className="hbtn hbtn--bag" onClick={() => cart.open(true)} aria-label={`Open bag, ${c.count} item${c.count === 1 ? '' : 's'}`}>
              <Bag /><span className="hbtn__t">Bag</span><span className="hbtn__count" aria-hidden>{c.count}</span>
            </button>
            <button className="hbtn hbtn--menu" onClick={() => ui.menu(true)} aria-label="Open menu" aria-expanded={u.menu}><Menu /></button>
          </div>
        </div>
      </header>
      <Modal open={u.menu} onClose={() => ui.menu(false)} label="Menu" side="center" className="menu">
        <nav aria-label="Mobile">
          {NAV.map(([id, l], i) => (
            <a key={id} href={'#' + id} onClick={(e) => { e.preventDefault(); go(id) }}>
              <span className="menu__n">0{i + 1}</span><span className="serif">{l}</span>
            </a>
          ))}
        </nav>
        <p className="menu__foot">Tue to Sun, 10am to 7pm · Agra<br /><a href="mailto:hello@petalandroot.example">hello@petalandroot.example</a></p>
      </Modal>
    </>
  )
}
