import { useCallback, useEffect, useRef, useState } from 'react'
import { detectTier, webglAvailable } from '../three/support'
import { stage } from '../three/stage'
import type { Engine } from '../three/engine'
import type { HoverInfo } from '../three/engine'
import type { buildChoreo as BuildChoreo } from '../three/choreo'
import { scrollToId } from '../store/ui'
import { useReducedMotion } from './hooks'
import { Expand, Pause, Play, Reset } from './Icons'
import { Arrow } from './Icons'

export function Film() {
  const wrap = useRef<HTMLElement>(null)
  const stageEl = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const eng = useRef<Engine | null>(null)
  const [pct, setPct] = useState(0)
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [hover, setHover] = useState<HoverInfo | null>(null)
  const [paused, setPaused] = useState(false)
  const [motion, setMotion] = useState(1)
  const [info, setInfo] = useState('')
  const [scene, setScene] = useState(1)
  const reduce = useReducedMotion()

  const [choreo, setChoreo] = useState<typeof BuildChoreo | null>(null)

  useEffect(() => {
    if (!webglAvailable()) { setFallback(true); return }
    const c = canvas.current!
    let alive = true
    let cleanup = () => {}
    // three.js and the engine arrive as their own chunk, after the page has painted
    Promise.all([import('../three/engine'), import('../three/choreo'), import('gsap')]).then(([{ Engine, S }, ch, { default: gsap }]) => {
      if (!alive) return
      const e = new Engine(c, detectTier())
      eng.current = e
      stage.engine = e
      e.onProgress = (p) => setPct(Math.round(p * 100))
      e.onHover = (h) => setHover(h)
      e.init().then(() => {
        if (!alive) return
        setReady(true)
        setChoreo(() => ch.buildChoreo)
        setInfo(`${e.stats.points.toLocaleString('en-IN')} points · ${e.tier.tier} quality`)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) S.reveal = 1
        else gsap.fromTo(S, { reveal: 0 }, { reveal: 1, duration: 3.2, ease: 'power2.out', delay: 0.15 })
      }).catch(() => setFallback(true))
      const ro = new ResizeObserver(() => { e.resize() })
      ro.observe(c)
      const io = new IntersectionObserver(([en]) => e.setVisible(en.isIntersecting), { rootMargin: '0px', threshold: 0.01 })
      io.observe(stageEl.current!)
      const lost = (ev: Event) => { ev.preventDefault(); setFallback(true) }
      c.addEventListener('webglcontextlost', lost)
      cleanup = () => {
        ro.disconnect(); io.disconnect()
        c.removeEventListener('webglcontextlost', lost)
        e.dispose()
        stage.engine = null
      }
    }).catch(() => setFallback(true))
    return () => { alive = false; cleanup() }
  }, [])

  // scroll choreography: rebuilt when the aspect class changes
  useEffect(() => {
    if (reduce || fallback || !choreo) return
    const film = wrap.current!
    let mm: ReturnType<typeof import('gsap').default.matchMedia> | undefined
    let dead = false
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ default: gsap }, { ScrollTrigger }]) => {
      if (dead) return
      mm = gsap.matchMedia()
      mm.add({ wide: '(min-aspect-ratio: 5/4)', narrow: '(max-aspect-ratio: 5/4)' }, (ctx) => {
        const wide = !!ctx.conditions?.wide
        film.style.setProperty('--film-scenes', wide ? '6' : '5.2')
        const kill = choreo(film, wide, setScene)
        ScrollTrigger.refresh()
        return kill
      })
    })
    return () => { dead = true; mm?.revert(); film.style.removeProperty('--film-scenes') }
  }, [reduce, fallback, choreo])

  useEffect(() => { if (reduce) setMotion(0) }, [reduce])
  useEffect(() => { eng.current?.setMotion(reduce ? 0 : motion) }, [motion, reduce])
  useEffect(() => { eng.current?.setPaused(paused) }, [paused])

  const fs = useCallback(() => {
    const el = stageEl.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else el.requestFullscreen?.().catch(() => {})
  }, [])

  const enter = () => {
    const f = wrap.current
    if (!f || reduce) { scrollToId('shop'); return }
    // jump to the middle of scene 2, where the camera is closest to the petals
    const y = f.offsetTop + (f.offsetHeight - innerHeight) * (1.5 / 5)
    scrollTo({ top: y, behavior: 'smooth' })
  }

  return (
    <>
    <section ref={wrap} id="top" className={`film ${reduce ? 'film--rm' : ''}`} data-tone="dark" aria-label="Petal and Root, an introduction">
      <div ref={stageEl} className="film__stage">
        <div className="film__bg" />
        <canvas ref={canvas} className="film__canvas" aria-hidden="true" />
        {fallback && (
          <div className="film__fb" role="img" aria-label="A still arrangement of crimson and rose lilies on a dark ground">
            <img src="/img/hero-still.webp" alt="" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
          </div>
        )}
        {!ready && !fallback && (
          <div className="film__load" role="status">
            <span className="serif">Gathering petals</span>
            <span className="film__bar"><i style={{ transform: `scaleX(${pct / 100})` }} /></span>
          </div>
        )}

        <div className="film__scenes">
          <div className="scene scene--1" id="scene-1">
            <p className="eyebrow">Botanical garden shop · Agra</p>
            <h1 className="display">Every flower<br />has a <em className="it">story.</em></h1>
            <p className="lede">Lilies, peonies, roses and orchids, gathered by hand and given with care. Begin with a single bloom and follow it into the garden.</p>
            <button className="btn btn--ghost" onClick={enter}>Enter the garden <Arrow /></button>
          </div>
          <div className="scene scene--2" id="scene-2" aria-hidden={scene !== 2}>
            <p className="eyebrow">02 · A closer look</p>
            <h2 className="h2">Closer than<br />the eye <em className="it">allows</em></h2>
            <ul className="notes">
              <li data-n="FORM"><b>Form</b><span>Six tepals sweep back from the throat.</span></li>
              <li data-n="TEXTURE"><b>Texture</b><span>Ruffled edges, soft ribs and a velvet sheen.</span></li>
              <li data-n="DETAIL"><b>Detail</b><span>Wine freckles, a gold nectar ring, pollen-tipped stamens.</span></li>
            </ul>
          </div>
          <div className="scene scene--3" id="scene-3" aria-hidden={scene !== 3}>
            <p className="eyebrow">03 · The garden expands</p>
            <h2 className="h2">One bloom<br />becomes a <em className="it">garden</em></h2>
            <p className="lede">Peonies, roses, orchids and tulips drift in, each one drawn from its own structure.</p>
          </div>
          <div className="scene scene--4" id="scene-4" aria-hidden={scene !== 4}>
            <p className="eyebrow">04 · The art of arrangement</p>
            <h2 className="h2">Gathered stem<br />by <em className="it">stem</em></h2>
            <p className="lede">Foliage first, then the star, then the flowers that hold it together.</p>
          </div>
          <div className="scene scene--5" id="scene-5" aria-hidden={scene !== 5}>
            <p className="eyebrow">05 · The botanical atelier</p>
            <h2 className="display">Thoughtfully gathered.<br /><em className="it">Beautifully given.</em></h2>
            <button className="btn btn--forest" onClick={() => scrollToId('shop')} tabIndex={scene === 5 ? 0 : -1}>Explore our collection <Arrow /></button>
          </div>
        </div>

        {hover && (
          <div className="film__tip" style={{ left: hover.x, top: hover.y }} role="tooltip">
            <b className="serif">{hover.label}</b><span>{hover.blurb}</span>
          </div>
        )}

        {ready && (
          <div className="film__ctl" role="group" aria-label="Arrangement controls">
            <button className="iconbtn" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Resume motion' : 'Pause motion'} aria-pressed={paused}>{paused ? <Play /> : <Pause />}</button>
            <button className="iconbtn" onClick={() => eng.current?.resetCamera()} aria-label="Reset view"><Reset /></button>
            <button className="iconbtn" onClick={fs} aria-label="Toggle full screen"><Expand /></button>
            <label className="film__mo"><span>Motion</span>
              <input type="range" min={0} max={1.5} step={0.05} value={motion} onChange={(e) => setMotion(+e.target.value)} aria-label="Motion intensity" />
            </label>
          </div>
        )}
        <p className="film__hint" aria-hidden="true">Drag to turn · click a bloom</p>
        {info && <p className="film__info" aria-hidden="true">{info}</p>}
      </div>
    </section>
    {reduce && (
      <section className="sec tone-forest rm" data-tone="dark" aria-label="The story of the garden">
        <div className="wrap rm__g">
          <div><p className="eyebrow">A closer look</p><h2 className="h3">Form, texture and detail</h2><p>Six tepals sweep back from the throat, edges ruffle, and wine freckles lead to a gold nectar ring.</p></div>
          <div><p className="eyebrow">The garden expands</p><h2 className="h3">One bloom becomes a garden</h2><p>Peonies, roses, orchids and tulips, each drawn from its own structure.</p></div>
          <div><p className="eyebrow">The art of arrangement</p><h2 className="h3">Gathered stem by stem</h2><p>Foliage first, then the star, then the flowers that hold it together.</p></div>
          <div><p className="eyebrow">The botanical atelier</p><h2 className="h3">Thoughtfully gathered. Beautifully given.</h2><button className="btn btn--ghost" onClick={() => scrollToId('shop')} tabIndex={scene === 5 ? 0 : -1}>Explore our collection</button></div>
        </div>
      </section>
    )}
    </>
  )
}
