# Petal & Root: status record

Fictional botanical shop, Agra. React + TypeScript + Vite + Three.js (custom BufferGeometry and shaders) + GSAP ScrollTrigger. Run `npm run dev`, build with `npm run build`.

## Built
- Hero: 371,760-point procedural lily arrangement, GPU-deformed (reveal, breeze, pointer, ripple), adaptive quality tiers, WebGL fallback.
- Species, each built from its own structure: lily, rose, peony, tulip, orchid, hydrangea, anemone, wildflowers, peace lily.
- Five scroll scenes, scrubbed by ScrollTrigger and writing into the engine's camera and state. Lenis was left out on purpose.
- Shop: grid, filters, search, sort, favourites, quick add, product modal, cart drawer (localStorage), demo checkout with validation, seasonal collections, Find Your Bloom explorer, bouquet builder, flower finder, journal, story, sample testimonials, newsletter, footer, info modals.
- Product art: 8 separate still-life compositions plus collection, journal, hero-fallback and bouquet images, all rendered from our own engine.

## Final polish pass (this refinement)
- **Imagery:** vessels re-rendered denser (330k points, larger points, less speckle); warmer stone hydrangea vase and ochre tulip vase; tulips with varied head heights and curved stems; peony bouquet re-framed with a grounded shadow; orchid brighter; wildflower close-up fuller; journal tulip and hydrangea rebuilt as small stalk compositions. Hero, species builders and the five scenes were not touched.
- **Bouquet builder:** preview now shows a hand-tied paper cone in the chosen wrap (kraft, ivory, forest), larger heads, a caption of the current arrangement, a fade while it re-arranges. Rows highlight when selected, show per-stem subtotals, 44px quantity buttons, a stem-count meter, a stems + wrap price breakdown, preset chips that show when active, wrap swatches as large tiles.
- **Mobile:** fixed the menu button being clipped off-screen at 390px; added a soft scrim behind pinned scene text so copy stays readable over the lily.
- **Performance:** engine, choreography and GSAP are loaded after first paint; Explorer, Builder, Finder and product modal are separate chunks. Removed two ineffective lazy imports (Checkout and ArticleModal live in already-eager modules).
- **Accessibility:** axe-core (WCAG 2.1 AA + best practice) went from 3 serious findings to 0 on top of page, product modal, cart drawer, explorer, builder and the end of the page. Darker rose accent on light sections, darker muted text, scene aria-hidden follows the active scene (final CTA is no longer hidden-but-focusable), cart header no longer a second banner landmark.

## Tested (scripted Playwright, Chromium, software WebGL)
- 32 shop-flow checks and 21 interaction checks pass on the dev server and on the production preview, with no page errors.
- Visual review of hero to footer on desktop; scenes 1 to 5, explorer, builder, finder, shop on a 390px viewport; reduced-motion fallback.
- No horizontal page overflow at 390, 768, 1024, 1920 (768 reports only the intentional collections scroller).
- axe-core automated audit as above.
- `npm run build` clean, no warnings.

## Not tested / limits
- No real GPU: software WebGL runs the full hero at about 3 to 6 fps, so real-GPU frame rate is unknown. Pausing when off-screen was verified.
- No real phone or tablet. Touch swipe could not be simulated (the CDP scroll gesture does nothing even on a blank test page), so touch scrolling over the pinned scenes is verified only by CSS (`touch-action: pan-y` on stage and canvases), not by a real swipe.
- No screen reader run, no Safari or Firefox run, no manual keyboard walk through every flow (Escape and focus return were checked for modals and the cart).
- axe cannot judge contrast of text over the WebGL canvas; the mobile scrim was judged by eye.
- axe reports "no h1" when the page is scrolled past the hero because scene 1 is visibility-hidden; the h1 exists at the top.
- Explorer memory growth was capped but not re-measured.
- Art is stylised particle illustration, not photography. Wildflower art is still the weakest asset.
- Builder preview density is reduced on low tiers; the denser look needs a real GPU to judge.

## Bundle (raw / gzip)
First load: index 56.8 / 17.7 KB, react 218 / 68 KB, CSS 46.6 / 12.1 KB. After paint: three 530 / 130 KB, gsap 114 / 45 KB, builders 38 / 15 KB, engine 15 KB. On demand: Explorer 5.3, Builder 6.3, Finder 4.4, ProductModal 3.1, studio 10.2 KB. Images 3.2 MB in `public/img`. Previously a single 1,005 KB / 291 KB bundle.
