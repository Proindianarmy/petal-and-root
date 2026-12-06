import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { S } from './engine'
import { stage } from './stage'

gsap.registerPlugin(ScrollTrigger)

const PAPER = '#f2efe6', FOREST = '#23392c', INK = '#080a08'

/**
 * Five scenes driven by scroll. The film section is tall; its stage is sticky, so
 * progress through the section scrubs one timeline that writes into S, the state
 * object the engine reads every frame. Scrolling moves the real 3D camera.
 *   t 0..1  Garden awakens      1..2  A closer look      2..3  The garden expands
 *   t 3..4  Art of arrangement  4..5  Enter the atelier
 */
export function buildChoreo(film: HTMLElement, wide: boolean, setScene: (n: number) => void) {
  const stageEl = film.querySelector<HTMLElement>('.film__stage')!
  const bg = film.querySelector<HTMLElement>('.film__bg')!
  const sc = (n: number) => film.querySelector<HTMLElement>(`#scene-${n}`)!
  const hint = film.querySelectorAll('.film__hint, .film__info')

  // start state
  const base = wide
    ? { heroX: 1.9, heroY: 0, heroScale: 1 }
    : { heroX: 0, heroY: 1.1, heroScale: 0.78 }
  Object.assign(S, base, { open: 0.25, garden: 0, compose: 0, exposure: 1, heroYaw: 0 })
  Object.assign(S.cam, { x: 0, y: 0.25, z: 11.5, lx: 0, ly: -0.15, lz: 0, fov: 34 })
  gsap.set(bg, { backgroundColor: INK })
  ;[2, 3, 4, 5].forEach((n) => gsap.set(sc(n), { autoAlpha: 0 }))
  gsap.set(sc(1), { autoAlpha: 1 })

  const tl = gsap.timeline({
    defaults: { ease: 'power1.inOut' },
    scrollTrigger: {
      trigger: film,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      onUpdate: (self) => {
        const t = self.progress * 5
        setScene(t < 0.75 ? 1 : t < 1.9 ? 2 : t < 2.9 ? 3 : t < 3.85 ? 4 : 5)
        film.dataset.tone = t > 4.3 ? 'light' : 'dark'
        if (t > 1.2 && stage.engine && !stage.engine.gardenBuilt) stage.engine.buildGarden()
        stageEl.classList.toggle('is-light', t > 4.3)
      },
    },
  })

  const show = (n: number, a: number, b: number, y = 28) => {
    tl.fromTo(sc(n), { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out', immediateRender: false }, a)
    if (b > 0) tl.to(sc(n), { autoAlpha: 0, y: -y, duration: 0.25, ease: 'power2.in' }, b)
  }

  // scene 1: the arrangement settles, text leaves
  tl.to(sc(1), { autoAlpha: 0, y: -40, duration: 0.3, ease: 'power2.in' }, 0.7)
  tl.to(hint, { autoAlpha: 0, duration: 0.2 }, 0.1)
  tl.to(S, { heroYaw: 0.18, open: 0.42, duration: 1 }, 0)
  tl.to(S.cam, { z: 10.4, y: 0.4, duration: 1 }, 0)

  // scene 2: push in to the main lily's petals
  const lilyX = wide ? 1.2 : 0
  tl.to(S.cam, wide
    ? { z: 4.6, y: 1.35, lx: lilyX - 1.5, ly: 0.9, fov: 28, duration: 1 }
    : { z: 5.6, y: 1.2, lx: 0, ly: 0.35, fov: 28, duration: 1 }, 1)
  tl.to(S, { heroX: lilyX, heroY: wide ? 0 : 0.2, heroScale: wide ? 1 : 0.95, heroYaw: -0.32, open: 0.95, duration: 1 }, 1)
  show(2, 1.12, 1.92)

  // scene 3: pull back, the garden arrives
  tl.to(S.cam, wide
    ? { x: 0, z: 17, y: 0.9, lx: -3.0, ly: -0.1, fov: 34, duration: 1 }
    : { x: 0, z: 19, y: 1.2, lx: 0, ly: 0.4, fov: 36, duration: 1 }, 2)
  tl.to(S, { heroX: 0, heroY: 0, heroScale: wide ? 0.82 : 0.75, heroYaw: 0.2, open: 0.7, duration: 1 }, 2)
  tl.to(S, { garden: 1, duration: 0.8, ease: 'power1.out' }, 1.85)
  show(3, 2.12, 2.92)

  // scene 4: the stems are gathered into one arrangement; the ground turns green
  tl.to(S, { compose: 1, heroScale: wide ? 0.78 : 0.7, heroY: wide ? -0.2 : 0.1, heroYaw: 0, duration: 0.9 }, 2.95)
  tl.to(S.cam, wide
    ? { z: 13, y: 0.9, lx: -3.0, ly: -0.1, fov: 34, duration: 0.9 }
    : { z: 15.5, y: 1.0, ly: 0.2, fov: 36, duration: 0.9 }, 2.95)
  tl.to(bg, { backgroundColor: FOREST, duration: 0.9, ease: 'none' }, 2.95)
  show(4, 3.1, 3.92)

  // scene 5: forest to parchment, the arrangement settles low, the shop begins
  tl.to(bg, { backgroundColor: PAPER, duration: 0.8, ease: 'none' }, 3.9)
  tl.to(S, { exposure: 0.92, heroScale: wide ? 0.7 : 0.6, heroY: wide ? -0.6 : -0.2, duration: 0.9 }, 3.9)
  tl.to(S.cam, wide ? { z: 15, y: 0.2, lx: 0, ly: 3.3, duration: 0.9 } : { z: 16, y: 0.2, ly: 2.2, duration: 0.9 }, 3.9)
  show(5, 4.45, 0, 30)
  tl.to({}, { duration: 0.2 }, 4.8) // hold

  return () => {
    tl.scrollTrigger?.kill()
    tl.kill()
  }
}
