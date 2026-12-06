import type { Species } from '../three/types'

export type Category = 'Bouquets' | 'Arrangements' | 'Plants' | 'Seasonal'

export interface Product {
  id: string
  name: string
  price: number
  category: Category
  species: Species
  variant: number
  blurb: string
  long: string
  tags: string[]
  palette: string[]
  occasions: string[]
  style: 'Bouquet' | 'Arrangement' | 'Potted plant' | 'Loose stems'
  care: string
  img: string
  bg: string
  added: number
}

export const products: Product[] = [
  {
    id: 'crimson-lily', name: 'Crimson Lily Arrangement', price: 2450, category: 'Arrangements', species: 'lily', variant: 0,
    blurb: 'Deep crimson lilies in a low ceramic bowl.', long: 'Five stems of crimson lilies with eucalyptus, arranged in a low bowl. Buds open over the first few days, so you get a week of changing shape.',
    tags: ['Fragrant', 'Statement'], palette: ['deep', 'warm'], occasions: ['Anniversary', 'Romance', 'Housewarming'], style: 'Arrangement',
    care: 'Trim stems on a slant, change water every two days, and pinch off the orange anthers to prevent staining.', img: '/img/crimson-lily.webp', bg: '#1d0a10', added: 6,
  },
  {
    id: 'blush-peony', name: 'Blush Peony Bouquet', price: 1950, category: 'Bouquets', species: 'peony', variant: 0,
    blurb: 'Seven soft blush peonies, hand tied.', long: 'Seven blush peonies, hand tied and wrapped in recycled paper. Peonies are a short-season flower, so this bouquet is only available while they are in bloom.',
    tags: ['Seasonal', 'Soft'], palette: ['soft', 'pastel'], occasions: ['Birthday', 'Thank you', 'New baby'], style: 'Bouquet',
    care: 'Keep out of direct sun. Buds look tight on arrival and open fully in two to three days.', img: '/img/blush-peony.webp', bg: '#2a1a1f', added: 8,
  },
  {
    id: 'garden-roses', name: 'English Garden Roses', price: 1750, category: 'Bouquets', species: 'rose', variant: 1,
    blurb: 'Full, scented roses in blush and cream.', long: 'A loose bouquet of scented garden roses in blush and cream. Garden roses are fuller than florist roses and drop petals sooner, which is part of their charm.',
    tags: ['Scented', 'Classic'], palette: ['soft', 'warm'], occasions: ['Anniversary', 'Romance', 'Birthday'], style: 'Bouquet',
    care: 'Remove any leaves below the waterline. Re-cut stems every two days.', img: '/img/garden-roses.webp', bg: '#231519', added: 5,
  },
  {
    id: 'white-orchid', name: 'White Phalaenopsis Orchid', price: 2850, category: 'Plants', species: 'orchid', variant: 0,
    blurb: 'A long-lasting arching spray in a glazed pot.', long: 'A potted phalaenopsis with an arching spray of white flowers and a plum lip. Flowers can last two to three months indoors.',
    tags: ['Long lasting', 'Indoor'], palette: ['white', 'soft'], occasions: ['Housewarming', 'Thank you', 'Sympathy'], style: 'Potted plant',
    care: 'Bright indirect light. Water weekly by soaking the roots for ten minutes, then drain fully.', img: '/img/white-orchid.webp', bg: '#10161a', added: 3,
  },
  {
    id: 'sunset-tulips', name: 'Sunset Tulip Bunch', price: 1450, category: 'Seasonal', species: 'tulip', variant: 0,
    blurb: 'Ten tulips in flame orange and amber.', long: 'Ten tulips in warm orange and amber. Tulips keep growing in the vase and lean toward light, so give the vase a quarter turn each day.',
    tags: ['Spring', 'Bright'], palette: ['warm', 'bold'], occasions: ['Birthday', 'Thank you', 'Cheer up'], style: 'Bouquet',
    care: 'Use cool water. Tulips drink heavily, so top up daily.', img: '/img/sunset-tulips.webp', bg: '#1a1208', added: 9,
  },
  {
    id: 'blue-hydrangea', name: 'Blue Hydrangea Cloud', price: 1650, category: 'Arrangements', species: 'hydrangea', variant: 0,
    blurb: 'Three cloud-like heads in a stone vase.', long: 'Three large hydrangea heads in soft blue, set in a stone vase. A single head fills a room.',
    tags: ['Voluminous', 'Cool tones'], palette: ['cool', 'pastel'], occasions: ['Housewarming', 'Get well', 'Birthday'], style: 'Arrangement',
    care: 'Hydrangeas are thirsty. If a head droops, submerge it in cool water for 30 minutes.', img: '/img/blue-hydrangea.webp', bg: '#0e1420', added: 7,
  },
  {
    id: 'anemone-mix', name: 'Seasonal Anemone Mix', price: 1850, category: 'Seasonal', species: 'anemone', variant: 2,
    blurb: 'Purple, white and blush anemones with dark hearts.', long: 'A tight posy of anemones in deep purple, white and blush. They close at night and reopen by morning.',
    tags: ['Cool season', 'Dramatic'], palette: ['deep', 'cool'], occasions: ['Birthday', 'Thank you', 'Romance'], style: 'Bouquet',
    care: 'Keep in a cool room. Stems are delicate, so cut them under water.', img: '/img/anemone-mix.webp', bg: '#140d1c', added: 4,
  },
  {
    id: 'peace-lily', name: 'Potted Peace Lily', price: 899, category: 'Plants', species: 'peacelily', variant: 0,
    blurb: 'Glossy leaves and white spathes in a terracotta pot.', long: 'A peace lily in a hand-finished terracotta pot. It tolerates low light and tells you when it needs water by drooping.',
    tags: ['Easy care', 'Low light'], palette: ['white', 'green'], occasions: ['Housewarming', 'Sympathy', 'Thank you'], style: 'Potted plant',
    care: 'Water when the top two centimetres of soil are dry. Wipe leaves monthly.', img: '/img/peace-lily.webp', bg: '#0e1a12', added: 2,
  },
]

export const rupee = (n: number) => '₹' + n.toLocaleString('en-IN')

export interface BouquetStem {
  id: string
  name: string
  price: number
  species: Species
  variant: number
  swatch: string
  note: string
}
export const stems: BouquetStem[] = [
  { id: 'rose', name: 'Roses', price: 180, species: 'rose', variant: 0, swatch: '#9a1230', note: 'Deep red garden roses' },
  { id: 'lily', name: 'Lilies', price: 260, species: 'lily', variant: 1, swatch: '#e8689a', note: 'Rose-pink, fragrant' },
  { id: 'tulip', name: 'Tulips', price: 120, species: 'tulip', variant: 0, swatch: '#f0743a', note: 'Flame orange' },
  { id: 'peony', name: 'Peonies', price: 320, species: 'peony', variant: 0, swatch: '#f3c3cf', note: 'Blush, in season' },
  { id: 'foliage', name: 'Seasonal foliage', price: 60, species: 'foliage', variant: 0, swatch: '#8fb0a0', note: 'Silver eucalyptus' },
]

export interface Collection {
  id: string
  name: string
  line: string
  body: string
  species: Species
  variant: number
  bg: string
  fg: string
  accent: string
  img: string
}
export const collections: Collection[] = [
  { id: 'spring', name: 'The Spring Edit', line: 'Tulips, anemones and the first peonies.', body: 'Cool mornings and soft light. Short-season flowers, cut only while they last.', species: 'tulip', variant: 1, bg: '#e9e2cf', fg: '#23392c', accent: '#c77f78', img: '/img/col-spring.webp' },
  { id: 'romance', name: 'Romance in Bloom', line: 'Crimson lilies and deep red roses.', body: 'Dark colour, heavy scent. For anniversaries and for no reason at all.', species: 'rose', variant: 0, bg: '#2a0d16', fg: '#f4e6dc', accent: '#c3a16b', img: '/img/col-romance.webp' },
  { id: 'serene', name: 'Soft & Serene', line: 'Blush, cream and white.', body: 'A quiet palette for tables, bedside shelves and sympathy cards.', species: 'peony', variant: 1, bg: '#efe9de', fg: '#2c3a30', accent: '#647657', img: '/img/col-serene.webp' },
  { id: 'wild', name: 'The Wild Garden', line: 'Meadow stems and seed heads.', body: 'Loose, uneven and a little untidy, the way flowers grow outdoors.', species: 'wildflower', variant: 0, bg: '#23392c', fg: '#f2efe6', accent: '#e9b2c8', img: '/img/col-wild.webp' },
  { id: 'gift', name: 'Botanical Gifting', line: 'Potted orchids and peace lilies.', body: 'Plants that stay. Each one arrives with a care card and a handwritten note.', species: 'orchid', variant: 1, bg: '#161c1f', fg: '#f2efe6', accent: '#c77f78', img: '/img/col-gift.webp' },
]

export interface Article {
  id: string
  title: string
  kicker: string
  minutes: number
  species: Species
  variant: number
  img: string
  body: string[]
}
export const articles: Article[] = [
  { id: 'lilies', title: 'How to care for lilies', kicker: 'Care guide', minutes: 4, species: 'lily', variant: 0, img: '/img/j-lily.webp', body: [
    'Buy lilies when the lowest bud is just beginning to show colour. The rest will open over the next week.',
    'Cut a centimetre off each stem on a slant and strip any leaves that would sit below the waterline.',
    'As each flower opens, pinch out the orange anthers with a tissue. This stops pollen staining petals, fabric and skin, and it makes the flower last longer.',
    'Keep the vase away from fruit bowls and radiators. Ripening fruit gives off ethylene, which ages flowers faster.',
    'Lilies are toxic to cats. If you share your home with one, choose another flower.',
  ] },
  { id: 'roses', title: 'Keeping roses fresh', kicker: 'Care guide', minutes: 3, species: 'rose', variant: 1, img: '/img/j-rose.webp', body: [
    'Roses drink through the stem, so the cut matters more than anything else. Use sharp scissors and cut at an angle.',
    'Remove the outer guard petals only if they look bruised. They are there to protect the bloom.',
    'Change the water every two days and re-cut the stems each time. A clean vase is as important as clean water.',
    'If a rose droops early, wrap it in paper and stand it in deep water for an hour. Many revive.',
  ] },
  { id: 'indoor', title: 'Choosing indoor flowering plants', kicker: 'Plants', minutes: 5, species: 'orchid', variant: 0, img: '/img/j-orchid.webp', body: [
    'Start with your light. Phalaenopsis orchids like bright, indirect light. Peace lilies cope with shade.',
    'Be honest about how often you will water. Orchids prefer a weekly soak. Peace lilies prefer being watched and watered when they sulk.',
    'Check that the pot has drainage. Soggy roots are the most common reason indoor plants fail.',
    'A flowering plant is not for ever. Many reflower once a year if given a rest and a little feed.',
  ] },
  { id: 'seasons', title: 'Understanding seasonal flowers', kicker: 'Seasons', minutes: 4, species: 'tulip', variant: 1, img: '/img/j-tulip.webp', body: [
    'Every flower has a time. Tulips and anemones come in late winter, peonies in late spring, lilies and hydrangeas through summer.',
    'Seasonal flowers cost less, smell better and last longer because they have travelled less far.',
    'If you want a flower that is out of season, ask us. We will tell you honestly if it will disappoint.',
  ] },
  { id: 'home', title: 'Creating beautiful home arrangements', kicker: 'Styling', minutes: 6, species: 'hydrangea', variant: 0, img: '/img/j-hydrangea.webp', body: [
    'Choose the vase first. A tall vase wants long, simple stems. A low bowl wants dense, rounded flowers.',
    'Work in odd numbers and in layers: foliage first, then the largest flower, then the smaller flowers that fill the gaps.',
    'Let one flower be the star. Everything else should support it.',
    'Turn the arrangement as you build it. A good arrangement should look right from every side.',
  ] },
]

export const testimonials = [
  { name: 'Sample customer A', place: 'Agra', text: 'The lilies opened one by one over a week. Every morning there was something new on the table.' },
  { name: 'Sample customer B', place: 'Agra', text: 'I chose the date and the note online and the bouquet arrived on time. It looked better than the picture.' },
  { name: 'Sample customer C', place: 'Agra', text: 'My orchid has been in flower for ten weeks. The care card was simple and it worked.' },
]
