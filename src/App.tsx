import { Suspense, lazy, useEffect, useState } from 'react'
import { Header } from './components/Header'
import { Film } from './components/Film'
import { Shop } from './components/Shop'
import { CartDrawer, Checkout } from './components/Cart'
import { ArticleModal, Collections, Footer, InfoModal, Journal, Newsletter, Story } from './components/Sections'
import { useUI } from './store/ui'

// below-the-fold interactive modules load as their own chunks
const loadExplorer = () => import('./components/Explorer')
const loadBuilder = () => import('./components/Builder')
const loadFinder = () => import('./components/Finder')
const loadProduct = () => import('./components/ProductModal')
const Explorer = lazy(() => loadExplorer().then((m) => ({ default: m.Explorer })))
const Builder = lazy(() => loadBuilder().then((m) => ({ default: m.Builder })))
const Finder = lazy(() => loadFinder().then((m) => ({ default: m.Finder })))
const ProductModal = lazy(() => loadProduct().then((m) => ({ default: m.ProductModal })))

function Holder({ id, tone, label, h }: { id: string; tone: string; label: string; h: number }) {
  return (
    <section id={id} className={`sec ${tone}`} data-tone={tone === 'tone-dark' ? 'dark' : tone === 'tone-forest' ? 'dark' : 'light'} aria-busy="true" aria-label={label} style={{ minHeight: h }}>
      <p className="holder serif" role="status">Loading {label.toLowerCase()}…</p>
    </section>
  )
}

export default function App() {
  const u = useUI()
  // keep a modal mounted once it has been opened, so closing and reopening keeps its state
  const [seen, setSeen] = useState({ product: false, checkout: false, article: false })
  useEffect(() => {
    if (u.product && !seen.product) setSeen((s) => ({ ...s, product: true }))
    if (u.checkout && !seen.checkout) setSeen((s) => ({ ...s, checkout: true }))
    if (u.article && !seen.article) setSeen((s) => ({ ...s, article: true }))
  }, [u.product, u.checkout, u.article, seen])
  // warm the chunks once the hero has had a moment to start
  useEffect(() => {
    const w = () => { loadProduct(); loadFinder(); loadBuilder(); loadExplorer() }
    const id = (window as unknown as { requestIdleCallback?: (f: () => void, o?: object) => number }).requestIdleCallback
    const t = id ? id(w, { timeout: 6000 }) : window.setTimeout(w, 4000)
    return () => { if (!id) clearTimeout(t as number) }
  }, [])
  return (
    <>
      <Header />
      <main>
        <Film />
        <Shop />
        <Collections />
        <Suspense fallback={<Holder id="explore" tone="tone-dark" label="The flower explorer" h={900} />}><Explorer /></Suspense>
        <Suspense fallback={<Holder id="builder" tone="tone-light2" label="The bouquet builder" h={900} />}><Builder /></Suspense>
        <Suspense fallback={<Holder id="finder" tone="tone-forest" label="The flower finder" h={600} />}><Finder /></Suspense>
        <Story />
        <Journal />
        <Newsletter />
      </main>
      <Footer />
      <CartDrawer />
      <Suspense fallback={null}>
        {(u.product || seen.product) && <ProductModal />}
        {(u.checkout || seen.checkout) && <Checkout />}
        {(u.article || seen.article) && <ArticleModal />}
      </Suspense>
      <InfoModal />
    </>
  )
}
