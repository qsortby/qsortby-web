/**
 * The demo store every product mock on the site is dressed as: "Saltmoor", a fictional home-fragrance shop.
 * One catalogue, so a product keeps its name and photo wherever it appears.
 *
 * Photos: public/products/photo/<slug>.webp, made by design/products/generate.mjs (prompts + seeds in
 * design/products/products.json).
 *
 * No prices here on purpose: each mock keeps its own price literals, because several of them are a sum
 * (HeroFlow's $64 + $22 = $86 and "$16 away", Offer's "$12 away"). Change a price where it is shown, and
 * re-check that component's totals.
 */
export const STORE = 'Saltmoor';

export const PRODUCTS = {
  'fig-candle': 'Fig & Cedar Candle',
  'room-spray': 'Linen Room Spray',
  'wick-trimmer': 'Brass Wick Trimmer',
  'aroma-diffuser': 'Stone Aroma Diffuser',
  'travel-trio': 'Travel Candle Set',
  'diffuser-refill': 'Reed Diffuser Refill',
  'perfume-noir': 'Noir Eau de Parfum',
  'perfume-oud': 'Oud Eau de Parfum',
  'wax-melts': 'Wax Melts',
  'candle-snuffer': 'Candle Snuffer',
  'gift-box': 'Gift Wrap',
  'rose-gift-set': 'Rose Gift Set',
  'amber-candle-duo': 'Amber Candle Duo',
  'reed-diffuser': 'Reed Diffuser',
  'care-kit': 'Wick Care Kit',
  'refill-pack': 'Refill Pack, 500ml',
  'travel-candle': 'Travel Candle',
} as const;

export type Slug = keyof typeof PRODUCTS;

/** The product photo. */
export const photo = (slug: Slug) => `/products/photo/${slug}.webp`;
export const productName = (slug: Slug) => PRODUCTS[slug];
