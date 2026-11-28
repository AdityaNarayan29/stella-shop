import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * beauty-fragrance (rank 3) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['beauty-fragrance'] in rules.ts: 18-20 products including fixtures; 3 sale, 1 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with BF-. Validate with checkCategory('beauty-fragrance', products).
 *
 * With the fixture oud-noir-eau-de-parfum (fragrance, sale 15%, new-arrivals) the category has 19 products:
 * 7 fragrance, 6 skincare, 6 makeup. Base prices are whole AED ending in 5.
 */

const VOLUMES_50_100 = { title: 'Volume', values: ['50 ml', '100 ml'] } as const;

export const products: readonly SeedProduct[] = [
  // ----------------------------------------------------------------------------------------------- fragrance
  {
    handle: 'musk-atelier-white-musk-extrait',
    title: 'Musk Atelier White Musk Extrait',
    brand: 'Musk Atelier',
    category: 'fragrance',
    description:
      'A clean, skin-close musk built around soft white florals and a whisper of pear.\n\n' +
      'The extrait concentration keeps it quiet but steady through a long day, so it works as well at the office ' +
      'as it does at dinner.\n\n' +
      'Layer it under a warmer scent or wear it on its own.',
    options: [{ title: 'Volume', values: ['30 ml', '50 ml', '100 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-MA-WMX',
      options: [{ title: 'Volume', values: ['30 ml', '50 ml', '100 ml'] }],
      price: (v) => ({ '30 ml': 185, '50 ml': 285, '100 ml': 425 })[v.Volume ?? ''] ?? 285,
      stock: (v) => ({ '30 ml': 42, '50 ml': 26, '100 ml': 0 })[v.Volume ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Concentration', value: 'Extrait de parfum' },
      { label: 'Notes', value: 'White musk, pear, orris' },
      { label: 'Family', value: 'Musky floral' },
    ],
    sort_rank: 1301,
    image_count: 3,
    released: '2026-01-04',
  },
  {
    handle: 'lumiere-sands-desert-bloom-eau-de-parfum',
    title: 'Lumière Sands Desert Bloom Eau de Parfum',
    brand: 'Lumière Sands',
    category: 'fragrance',
    description:
      'Desert Bloom pairs orange blossom with a warm base of sandalwood and honeyed amber.\n\n' +
      'It opens bright and sunny, then dries down to something soft and golden that sits close to the skin by ' +
      'evening.',
    options: [{ title: 'Volume', values: ['50 ml', '100 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-LS-DBL',
      options: [VOLUMES_50_100],
      price: (v) => (v.Volume === '50 ml' ? 225 : 345),
      stock: (v) => (v.Volume === '50 ml' ? 38 : 21),
    }),
    specs: [
      { label: 'Concentration', value: 'Eau de parfum' },
      { label: 'Notes', value: 'Orange blossom, sandalwood, amber' },
      { label: 'Family', value: 'Floral amber' },
      { label: 'Bottle', value: 'Frosted glass with a magnetic cap' },
    ],
    sort_rank: 1302,
    collections: ['featured'],
    image_count: 4,
    released: '2026-02-05',
  },
  {
    handle: 'oud-noir-amber-majlis-perfume-oil',
    title: 'Oud Noir Amber Majlis Perfume Oil',
    brand: 'Oud Noir',
    category: 'fragrance',
    description:
      'An alcohol-free perfume oil of smoky amber, rose and a thread of oud, made for evenings with family and ' +
      'friends.\n\n' +
      'A single touch on the wrist is enough. The roll-on bottle fits in a pocket or a clutch.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'BF-ON-AMO', options: [], price: 175, stock: 34 }),
    specs: [
      { label: 'Volume', value: '12 ml' },
      { label: 'Notes', value: 'Amber, rose, oud' },
      { label: 'Format', value: 'Roll-on oil, alcohol free' },
    ],
    sort_rank: 1303,
    image_count: 2,
    released: '2026-03-09',
  },
  {
    handle: 'petal-pearl-rose-dew-eau-de-toilette',
    title: 'Petal & Pearl Rose Dew Eau de Toilette',
    brand: 'Petal & Pearl',
    category: 'fragrance',
    description:
      'A fresh, green rose caught just after sunrise, with lychee on top and a soft musk underneath.\n\n' +
      'Light enough for hot afternoons and easy to wear every day.\n\n' +
      'The pink-tinted bottle looks lovely on a dressing table.',
    options: [{ title: 'Volume', values: ['50 ml', '100 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-PP-RDW',
      options: [VOLUMES_50_100],
      price: (v) => (v.Volume === '50 ml' ? 135 : 215),
      stock: (v) => (v.Volume === '50 ml' ? 55 : 30),
    }),
    specs: [
      { label: 'Concentration', value: 'Eau de toilette' },
      { label: 'Notes', value: 'Rose, lychee, musk' },
      { label: 'Family', value: 'Fresh floral' },
    ],
    sort_rank: 1304,
    sale_percent: 20,
    image_count: 3,
    released: '2026-04-10',
  },
  {
    handle: 'musk-atelier-cedar-smoke-eau-de-parfum',
    title: 'Musk Atelier Cedar Smoke Eau de Parfum',
    brand: 'Musk Atelier',
    category: 'fragrance',
    description:
      'Dry cedar, black pepper and a curl of incense smoke, rounded off with a soft leather accord.\n\n' +
      'A confident woody scent that suits cooler evenings and long drives into the mountains.',
    options: [{ title: 'Volume', values: ['50 ml', '100 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-MA-CSM',
      options: [VOLUMES_50_100],
      price: (v) => (v.Volume === '50 ml' ? 265 : 395),
      stock: (v) => (v.Volume === '50 ml' ? 24 : 16),
    }),
    specs: [
      { label: 'Concentration', value: 'Eau de parfum' },
      { label: 'Notes', value: 'Cedar, black pepper, incense, leather' },
      { label: 'Family', value: 'Woody spicy' },
    ],
    sort_rank: 1305,
    image_count: 3,
    released: '2026-05-12',
  },
  {
    handle: 'lumiere-sands-sea-salt-hair-mist',
    title: 'Lumière Sands Sea Salt Hair Mist',
    brand: 'Lumière Sands',
    category: 'fragrance',
    description:
      'A light, breezy mist of sea salt, neroli and driftwood for hair and scarves.\n\n' +
      'Spritz from arm’s length for a soft trail of scent after a beach morning or before heading out.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'BF-LS-SSM', options: [], price: 95, stock: 60 }),
    specs: [
      { label: 'Volume', value: '75 ml' },
      { label: 'Notes', value: 'Sea salt, neroli, driftwood' },
      { label: 'Use', value: 'Hair and fabric' },
    ],
    sort_rank: 1306,
    image_count: 2,
    released: '2026-07-07',
  },
  // ----------------------------------------------------------------------------------------------- skincare
  {
    handle: 'petal-pearl-rosewater-facial-mist',
    title: 'Petal & Pearl Rosewater Facial Mist',
    brand: 'Petal & Pearl',
    category: 'skincare',
    description:
      'A fine mist of rosewater and cucumber that feels cool and refreshing on the face.\n\n' +
      'Keep the small size in your bag for warm days and the large one on your dressing table.',
    options: [{ title: 'Volume', values: ['100 ml', '200 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-PP-RFM',
      options: [{ title: 'Volume', values: ['100 ml', '200 ml'] }],
      price: (v) => (v.Volume === '100 ml' ? 65 : 95),
      stock: (v) => (v.Volume === '100 ml' ? 80 : 45),
    }),
    specs: [
      { label: 'Key ingredients', value: 'Rosewater, cucumber extract' },
      { label: 'Skin type', value: 'All skin types' },
      { label: 'Finish', value: 'Dewy' },
    ],
    sort_rank: 1307,
    image_count: 2,
    released: '2026-01-20',
  },
  {
    handle: 'lumiere-sands-date-seed-face-oil',
    title: 'Lumière Sands Date Seed Face Oil',
    brand: 'Lumière Sands',
    category: 'skincare',
    description:
      'A silky blend of date seed, argan and jojoba oils with a soft, earthy scent.\n\n' +
      'Press a few drops into the skin after your moisturiser for a smooth, glowing finish.\n\n' +
      'The amber glass dropper bottle keeps the oil fresh.',
    options: [{ title: 'Volume', values: ['15 ml', '30 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-LS-DSO',
      options: [{ title: 'Volume', values: ['15 ml', '30 ml'] }],
      price: (v) => (v.Volume === '15 ml' ? 145 : 245),
      stock: (v) => (v.Volume === '15 ml' ? 28 : 0),
    }),
    specs: [
      { label: 'Key ingredients', value: 'Date seed, argan and jojoba oils' },
      { label: 'Skin type', value: 'Normal to dry' },
      { label: 'Format', value: 'Glass dropper bottle' },
      { label: 'Scent', value: 'Light, natural' },
    ],
    sort_rank: 1308,
    collections: ['new-arrivals'],
    image_count: 3,
    released: '2026-11-12',
  },
  {
    handle: 'musk-atelier-oud-body-cream',
    title: 'Musk Atelier Oud Body Cream',
    brand: 'Musk Atelier',
    category: 'skincare',
    description:
      'A rich body cream with shea butter and a gentle oud and musk scent that lingers on the skin.\n\n' +
      'It melts in quickly without feeling sticky, so you can dress straight away.',
    options: [{ title: 'Volume', values: ['200 ml', '400 ml'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-MA-OBC',
      options: [{ title: 'Volume', values: ['200 ml', '400 ml'] }],
      price: (v) => (v.Volume === '200 ml' ? 125 : 195),
      stock: (v) => (v.Volume === '200 ml' ? 47 : 22),
    }),
    specs: [
      { label: 'Key ingredients', value: 'Shea butter, sweet almond oil' },
      { label: 'Scent', value: 'Oud and musk' },
      { label: 'Texture', value: 'Rich cream' },
    ],
    sort_rank: 1309,
    image_count: 3,
    released: '2026-03-25',
  },
  {
    handle: 'petal-pearl-gentle-cleansing-balm',
    title: 'Petal & Pearl Gentle Cleansing Balm',
    brand: 'Petal & Pearl',
    category: 'skincare',
    description:
      'A soft balm that turns into a light oil as you massage it in, lifting away the day and your make-up.\n\n' +
      'Rinse with warm water for skin that feels clean and comfortable. Comes with a little bamboo spatula.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'BF-PP-GCB', options: [], price: 85, stock: 52 }),
    specs: [
      { label: 'Volume', value: '100 ml' },
      { label: 'Key ingredients', value: 'Camellia oil, oat extract' },
      { label: 'Skin type', value: 'All skin types' },
    ],
    sort_rank: 1310,
    image_count: 2,
    released: '2026-06-13',
  },
  {
    handle: 'lumiere-sands-daily-cloud-moisturiser',
    title: 'Lumière Sands Daily Cloud Moisturiser',
    brand: 'Lumière Sands',
    category: 'skincare',
    description:
      'A whipped, weightless moisturiser with aloe and squalane that sinks in fast and sits well under make-up.\n\n' +
      'Pick a single jar, or the duo so you always have a spare.',
    options: [{ title: 'Pack', values: ['Single', 'Duo'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-LS-DCM',
      options: [{ title: 'Pack', values: ['Single', 'Duo'] }],
      price: (v) => (v.Pack === 'Single' ? 115 : 205),
      stock: (v) => (v.Pack === 'Single' ? 64 : 18),
    }),
    specs: [
      { label: 'Volume', value: '50 ml per jar' },
      { label: 'Key ingredients', value: 'Aloe, squalane' },
      { label: 'Texture', value: 'Whipped gel cream' },
      { label: 'Skin type', value: 'Normal to combination' },
    ],
    sort_rank: 1311,
    image_count: 3,
    released: '2026-08-08',
  },
  {
    handle: 'petal-pearl-sheet-mask-set',
    title: 'Petal & Pearl Sheet Mask Set',
    brand: 'Petal & Pearl',
    category: 'skincare',
    description:
      'Soft cotton sheet masks soaked in a light essence of honey, rice water and green tea.\n\n' +
      'Settle in for fifteen minutes on a quiet evening, then pat the leftover essence into your skin.\n\n' +
      'Each mask is sealed in its own pouch.',
    options: [{ title: 'Pack', values: ['5 masks', '10 masks'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-PP-SMS',
      options: [{ title: 'Pack', values: ['5 masks', '10 masks'] }],
      price: (v) => (v.Pack === '5 masks' ? 55 : 95),
      stock: (v) => (v.Pack === '5 masks' ? 90 : 40),
    }),
    specs: [
      { label: 'Key ingredients', value: 'Honey, rice water, green tea' },
      { label: 'Material', value: 'Cotton sheet' },
      { label: 'Skin type', value: 'All skin types' },
    ],
    sort_rank: 1312,
    sale_percent: 25,
    image_count: 2,
    released: '2026-09-09',
  },
  // ----------------------------------------------------------------------------------------------- makeup
  {
    handle: 'petal-pearl-velvet-matte-lipstick',
    title: 'Petal & Pearl Velvet Matte Lipstick',
    brand: 'Petal & Pearl',
    category: 'makeup',
    description:
      'A soft-focus matte lipstick that glides on in one stroke and feels light on the lips.\n\n' +
      'Five shades, from an everyday nude to a deep dune red, each in a slim pearl-white case.',
    options: [{ title: 'Colour', values: ['Nude Sand', 'Rosewood', 'Desert Rose', 'Fig', 'Crimson Dune'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-PP-VML',
      options: [
        {
          title: 'Colour',
          values: ['Nude Sand', 'Rosewood', 'Desert Rose', 'Fig', 'Crimson Dune'],
          codes: ['NUD', 'RSW', 'DRS', 'FIG', 'CRD'],
        },
      ],
      price: 75,
      stock: (v) => ({ 'Nude Sand': 70, Rosewood: 48, 'Desert Rose': 36, Fig: 22 })[v.Colour ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Finish', value: 'Velvet matte' },
      { label: 'Weight', value: '3.5 g' },
      { label: 'Shades', value: '5' },
    ],
    sort_rank: 1313,
    image_count: 4,
    released: '2026-02-21',
  },
  {
    handle: 'lumiere-sands-glow-skin-tint',
    title: 'Lumière Sands Glow Skin Tint',
    brand: 'Lumière Sands',
    category: 'makeup',
    description:
      'A sheer, buildable tint that evens out the look of skin while letting it show through.\n\n' +
      'Blend with fingertips for a fresh, natural glow. Five shades from fair to deep.',
    options: [{ title: 'Colour', values: ['Fair', 'Light', 'Medium', 'Tan', 'Deep'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-LS-GST',
      options: [{ title: 'Colour', values: ['Fair', 'Light', 'Medium', 'Tan', 'Deep'] }],
      price: 135,
      stock: (v) => ({ Fair: 25, Light: 40, Medium: 44, Tan: 30, Deep: 0 })[v.Colour ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Volume', value: '30 ml' },
      { label: 'Coverage', value: 'Sheer to light' },
      { label: 'Finish', value: 'Natural glow' },
      { label: 'Shades', value: '5' },
    ],
    sort_rank: 1314,
    image_count: 3,
    released: '2026-04-26',
  },
  {
    handle: 'musk-atelier-kohl-eye-pencil',
    title: 'Musk Atelier Kohl Eye Pencil',
    brand: 'Musk Atelier',
    category: 'makeup',
    description:
      'A creamy kohl pencil that draws a soft, smoky line along the lash line and waterline.\n\n' +
      'Smudge it out with the built-in blender tip, or leave it crisp for a sharper look.',
    options: [{ title: 'Colour', values: ['Black', 'Smoke Brown', 'Midnight'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-MA-KEP',
      options: [{ title: 'Colour', values: ['Black', 'Smoke Brown', 'Midnight'] }],
      price: 45,
      stock: (v) => ({ Black: 120, 'Smoke Brown': 65, Midnight: 38 })[v.Colour ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Weight', value: '1.2 g' },
      { label: 'Texture', value: 'Creamy kohl' },
      { label: 'Extras', value: 'Blender tip, sharpener cap' },
    ],
    sort_rank: 1315,
    image_count: 3,
    released: '2026-05-28',
  },
  {
    handle: 'petal-pearl-pearl-highlighter-palette',
    title: 'Petal & Pearl Pearl Highlighter Palette',
    brand: 'Petal & Pearl',
    category: 'makeup',
    description:
      'Four pressed highlighters, from champagne to rose gold, in one mirrored compact.\n\n' +
      'Sweep a little along the cheekbones for a soft sheen, or build it up for an evening out.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'BF-PP-PHP', options: [], price: 115, stock: 33 }),
    specs: [
      { label: 'Shades', value: 'Champagne, pearl, peach, rose gold' },
      { label: 'Weight', value: '4 × 3 g' },
      { label: 'Case', value: 'Mirrored compact' },
    ],
    sort_rank: 1316,
    image_count: 2,
    released: '2026-07-23',
  },
  {
    handle: 'lumiere-sands-lash-lift-mascara',
    title: 'Lumière Sands Lash Lift Mascara',
    brand: 'Lumière Sands',
    category: 'makeup',
    description:
      'A curved brush and a light, flexible formula that lift and separate lashes without clumps.\n\n' +
      'Builds from natural to dramatic in a few coats and removes easily with warm water.',
    options: [{ title: 'Colour', values: ['Black', 'Brown'] }],
    variants: matrixVariants({
      skuPrefix: 'BF-LS-LLM',
      options: [{ title: 'Colour', values: ['Black', 'Brown'] }],
      price: 65,
      stock: (v) => (v.Colour === 'Black' ? 85 : 32),
    }),
    specs: [
      { label: 'Volume', value: '8 ml' },
      { label: 'Brush', value: 'Curved fibre brush' },
      { label: 'Removal', value: 'Warm water' },
    ],
    sort_rank: 1317,
    image_count: 2,
    released: '2026-08-24',
  },
  {
    handle: 'oud-noir-tinted-lip-balm',
    title: 'Oud Noir Tinted Lip Balm',
    brand: 'Oud Noir',
    category: 'makeup',
    description:
      'A sheer berry-tinted balm with a hint of vanilla and oud, in a weighty brass-coloured tube.\n\n' +
      'Wear it alone for a soft wash of colour or over lipstick for a glossy finish.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'BF-ON-TLB', options: [], price: 55, stock: 75 }),
    specs: [
      { label: 'Weight', value: '4 g' },
      { label: 'Shade', value: 'Sheer berry' },
      { label: 'Scent', value: 'Vanilla and oud' },
    ],
    sort_rank: 1318,
    image_count: 2,
    released: '2026-10-11',
  },
];
