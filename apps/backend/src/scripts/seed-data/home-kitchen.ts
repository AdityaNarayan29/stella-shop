import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * home-kitchen (rank 2) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['home-kitchen'] in rules.ts: 18-20 products including fixtures; 2 sale, 2 featured, 1 new-arrivals, 1 fully out of stock;
 * SKUs start with HK-. Validate with checkCategory('home-kitchen', products).
 *
 * With the fixtures dune-cast-iron-pan (cookware, featured) and zephyr-desk-fan (small-appliances, fully out of
 * stock) the category has 19 products: cookware 6, home-decor 6, small-appliances 7.
 */
export const products: readonly SeedProduct[] = [
  // Cookware (49-699 AED)
  {
    handle: 'dune-enamel-dutch-oven',
    title: 'Dune Enamel Dutch Oven',
    brand: 'Dune & Co',
    category: 'cookware',
    description:
      'A heavy enamelled cast iron pot with a snug, self-basting lid, made for slow-cooked machboos, stews and ' +
      'no-knead bread.\n\n' +
      'The glossy interior resists staining and needs no seasoning, and the wide loop handles stay easy to grip ' +
      'with oven gloves.\n\n' +
      'Choose the 24 cm pot for two to four people or the 28 cm pot for family gatherings.',
    options: [
      { title: 'Colour', values: ['Sand', 'Terracotta', 'Teal'] },
      { title: 'Size', values: ['24 cm', '28 cm'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'HK-DUNE-DO',
      options: [
        { title: 'Colour', values: ['Sand', 'Terracotta', 'Teal'] },
        { title: 'Size', values: ['24 cm', '28 cm'], codes: ['24', '28'] },
      ],
      price: (v) => (v.Size === '28 cm' ? 449 : 349),
      stock: (v, i) => (v.Colour === 'Teal' && v.Size === '28 cm' ? 0 : 8 + i * 3),
    }),
    specs: [
      { label: 'Material', value: 'Enamelled cast iron' },
      { label: 'Capacity', value: '3.8 L (24 cm), 5.6 L (28 cm)' },
      { label: 'Hob types', value: 'Gas, electric, induction, oven' },
      { label: 'Oven safe', value: 'Up to 250 °C' },
    ],
    sort_rank: 1201,
    image_count: 3,
    released: '2026-01-11',
  },
  {
    handle: 'saffron-house-clay-tagine',
    title: 'Saffron House Glazed Clay Tagine',
    brand: 'Saffron House',
    category: 'cookware',
    description:
      'A hand-glazed clay tagine with a tall conical lid that returns steam to the pot, keeping lamb, chicken ' +
      'and vegetables tender.\n\n' +
      'Use it on a low flame with the included heat diffuser or in the oven, then bring it straight to the ' +
      'table to serve.',
    options: [{ title: 'Size', values: ['Small', 'Large'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-SAF-TAG',
      options: [{ title: 'Size', values: ['Small', 'Large'], codes: ['S', 'L'] }],
      price: (v) => (v.Size === 'Large' ? 299 : 229),
      stock: (_, i) => 14 - i * 5,
    }),
    specs: [
      { label: 'Material', value: 'Glazed terracotta' },
      { label: 'Diameter', value: '26 cm (Small), 32 cm (Large)' },
      { label: 'Serves', value: '2-3 (Small), 4-6 (Large)' },
      { label: 'Included', value: 'Heat diffuser' },
    ],
    sort_rank: 1202,
    sale_percent: 15,
    image_count: 2,
    released: '2026-01-27',
  },
  {
    handle: 'corniche-ceramic-frying-pan',
    title: 'Corniche Ceramic Non-Stick Frying Pan',
    brand: 'Corniche',
    category: 'cookware',
    description:
      'A light aluminium frying pan with a smooth ceramic non-stick coating that releases eggs and halloumi with ' +
      'barely a drop of oil.\n\n' +
      'The stay-cool handle and induction-ready base make it an everyday pan for quick breakfasts and weeknight ' +
      'dinners.',
    options: [{ title: 'Size', values: ['20 cm', '24 cm', '28 cm'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-COR-FP',
      options: [{ title: 'Size', values: ['20 cm', '24 cm', '28 cm'], codes: ['20', '24', '28'] }],
      price: (v) => (v.Size === '20 cm' ? 99 : v.Size === '24 cm' ? 129 : 159),
      stock: (_, i) => 40 - i * 9,
    }),
    specs: [
      { label: 'Material', value: 'Aluminium, ceramic coating' },
      { label: 'Hob types', value: 'Gas, electric, induction' },
      { label: 'Handle', value: 'Stay-cool, riveted' },
      { label: 'Dishwasher safe', value: 'Yes' },
    ],
    sort_rank: 1203,
    image_count: 2,
    released: '2026-02-12',
  },
  {
    handle: 'dune-carbon-steel-wok',
    title: 'Dune Carbon Steel Wok 32 cm',
    brand: 'Dune & Co',
    category: 'cookware',
    description:
      'A hand-hammered carbon steel wok that heats fast and builds a natural non-stick patina the more you cook ' +
      'with it.\n\n' +
      'The flat base sits steady on any hob, and the long wooden handle keeps your hand clear of the heat while ' +
      'you toss noodles and stir-fries.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'HK-DUNE-WOK-32', options: [], price: 179, stock: 22 }),
    specs: [
      { label: 'Diameter', value: '32 cm' },
      { label: 'Material', value: 'Carbon steel, hand-hammered' },
      { label: 'Handle', value: 'Ash wood with helper loop' },
    ],
    sort_rank: 1204,
    image_count: 2,
    released: '2026-02-28',
  },
  {
    handle: 'saffron-house-steel-stockpot',
    title: 'Saffron House Stainless Stockpot',
    brand: 'Saffron House',
    category: 'cookware',
    description:
      'A tri-ply stainless steel stockpot sized for big batches of harees, lentil soup or rice for a crowd.\n\n' +
      'The thick encapsulated base spreads heat evenly so nothing catches, and the glass lid lets you check on ' +
      'a simmer without losing steam.',
    options: [{ title: 'Volume', values: ['6 L', '10 L'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-SAF-STK',
      options: [{ title: 'Volume', values: ['6 L', '10 L'], codes: ['6L', '10L'] }],
      price: (v) => (v.Volume === '10 L' ? 249 : 189),
      stock: (_, i) => 18 + i * 6,
    }),
    specs: [
      { label: 'Material', value: 'Tri-ply stainless steel' },
      { label: 'Lid', value: 'Tempered glass with steam vent' },
      { label: 'Hob types', value: 'Gas, electric, induction' },
    ],
    sort_rank: 1205,
    image_count: 2,
    released: '2026-03-16',
  },

  // Home decor (39-599 AED)
  {
    handle: 'corniche-ribbed-ceramic-vase',
    title: 'Corniche Ribbed Ceramic Vase',
    brand: 'Corniche',
    category: 'home-decor',
    description:
      'A stoneware vase with soft vertical ribs and a reactive glaze, so no two pieces catch the light quite ' +
      'the same way.\n\n' +
      'Fill it with fresh stems or leave it empty on a console; the sealed interior holds water without ' +
      'seeping.',
    options: [
      { title: 'Colour', values: ['Pearl', 'Sea Glass', 'Charcoal'] },
      { title: 'Size', values: ['Small', 'Large'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'HK-COR-VAS',
      options: [
        { title: 'Colour', values: ['Pearl', 'Sea Glass', 'Charcoal'], codes: ['PRL', 'SEA', 'CHR'] },
        { title: 'Size', values: ['Small', 'Large'], codes: ['S', 'L'] },
      ],
      price: (v) => (v.Size === 'Large' ? 149 : 89),
      stock: (v, i) => (v.Colour === 'Charcoal' && v.Size === 'Large' ? 0 : 12 + i * 2),
    }),
    specs: [
      { label: 'Material', value: 'Glazed stoneware' },
      { label: 'Height', value: '18 cm (Small), 30 cm (Large)' },
      { label: 'Watertight', value: 'Yes' },
    ],
    sort_rank: 1206,
    image_count: 3,
    released: '2026-04-01',
  },
  {
    handle: 'saffron-house-brass-lantern',
    title: 'Saffron House Pierced Brass Lantern',
    brand: 'Saffron House',
    category: 'home-decor',
    description:
      'A brass lantern pierced with a geometric star pattern that throws warm, lace-like shadows across the ' +
      'walls after sunset.\n\n' +
      'It takes a pillar candle or a battery tea light, and the hinged door and top ring make it easy to hang ' +
      'on a majlis terrace or set on a side table.',
    options: [{ title: 'Size', values: ['Medium', 'Large'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-SAF-LAN',
      options: [{ title: 'Size', values: ['Medium', 'Large'], codes: ['M', 'L'] }],
      price: (v) => (v.Size === 'Large' ? 249 : 169),
      stock: (_, i) => 16 - i * 4,
    }),
    specs: [
      { label: 'Material', value: 'Brass, antique finish' },
      { label: 'Height', value: '35 cm (Medium), 50 cm (Large)' },
      { label: 'Light source', value: 'Pillar candle or battery tea light' },
      { label: 'Use', value: 'Indoor and covered outdoor' },
    ],
    sort_rank: 1207,
    collections: ['featured'],
    image_count: 4,
    released: '2026-04-17',
  },
  {
    handle: 'corniche-linen-cushion-cover',
    title: 'Corniche Washed Linen Cushion Cover',
    brand: 'Corniche',
    category: 'home-decor',
    description:
      'A stone-washed linen cushion cover with a relaxed, lived-in texture that softens with every wash.\n\n' +
      'A hidden zip keeps the front clean, and the colours are drawn from the coast at dusk, so they mix easily ' +
      'on a sofa or bed.',
    options: [{ title: 'Colour', values: ['Sand', 'Olive', 'Indigo', 'Coral'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-COR-CUS',
      options: [
        {
          title: 'Colour',
          values: ['Sand', 'Olive', 'Indigo', 'Coral'],
          codes: ['SND', 'OLV', 'IND', 'CRL'],
        },
      ],
      price: 59,
      stock: (v, i) => (v.Colour === 'Coral' ? 0 : 30 + i * 5),
    }),
    specs: [
      { label: 'Material', value: '100% washed linen' },
      { label: 'Size', value: '50 x 50 cm' },
      { label: 'Closure', value: 'Concealed zip' },
      { label: 'Care', value: 'Machine wash 30 °C' },
    ],
    sort_rank: 1208,
    image_count: 2,
    released: '2026-05-03',
  },
  {
    handle: 'dune-woven-palm-basket',
    title: 'Dune Woven Palm Basket',
    brand: 'Dune & Co',
    category: 'home-decor',
    description:
      'A sturdy basket hand-woven from dried palm leaf with leather-wrapped handles, ready to hold throws, ' +
      'toys or a potted plant.\n\n' +
      'Each one is shaped by hand, so the weave and tone vary slightly from basket to basket.',
    options: [{ title: 'Size', values: ['Small', 'Medium', 'Large'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-DUNE-BSK',
      options: [{ title: 'Size', values: ['Small', 'Medium', 'Large'], codes: ['S', 'M', 'L'] }],
      price: (v) => (v.Size === 'Small' ? 49 : v.Size === 'Medium' ? 79 : 109),
      stock: (_, i) => 25 - i * 7,
    }),
    specs: [
      { label: 'Material', value: 'Palm leaf, leather handles' },
      { label: 'Diameter', value: '25 / 35 / 45 cm' },
      { label: 'Finish', value: 'Natural, unvarnished' },
    ],
    sort_rank: 1209,
    image_count: 2,
    released: '2026-05-19',
  },
  {
    handle: 'saffron-house-oud-candle',
    title: 'Saffron House Amber and Oud Candle',
    brand: 'Saffron House',
    category: 'home-decor',
    description:
      'A soy wax candle poured into a smoked glass tumbler, scented with warm amber, a thread of oud and a ' +
      'little cardamom.\n\n' +
      'The cotton wick burns cleanly and evenly, and the empty glass makes a neat holder for brushes or ' +
      'spoons afterwards.',
    options: [{ title: 'Weight', values: ['180 g', '360 g'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-SAF-CND',
      options: [{ title: 'Weight', values: ['180 g', '360 g'], codes: ['180', '360'] }],
      price: (v) => (v.Weight === '360 g' ? 119 : 69),
      stock: (_, i) => 45 - i * 15,
    }),
    specs: [
      { label: 'Wax', value: 'Soy blend' },
      { label: 'Burn time', value: 'About 40 h (180 g), 80 h (360 g)' },
      { label: 'Wick', value: 'Cotton' },
      { label: 'Notes', value: 'Amber, oud, cardamom' },
    ],
    sort_rank: 1210,
    image_count: 2,
    released: '2026-06-04',
  },
  {
    handle: 'corniche-arched-wall-mirror',
    title: 'Corniche Arched Wall Mirror',
    brand: 'Corniche',
    category: 'home-decor',
    description:
      'A tall arched mirror in a slim powder-coated frame that bounces daylight around a hallway or bedroom.\n\n' +
      'It hangs from two concealed brackets, included with fixings, and can also lean against the wall on a ' +
      'deep skirting.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'HK-COR-MIR', options: [], price: 399, stock: 9 }),
    specs: [
      { label: 'Size', value: '60 x 140 cm' },
      { label: 'Frame', value: 'Powder-coated steel, warm gold' },
      { label: 'Mounting', value: 'Two concealed brackets, fixings included' },
    ],
    sort_rank: 1211,
    image_count: 3,
    released: '2026-06-28',
  },

  // Small appliances (99-1299 AED)
  {
    handle: 'zephyr-gooseneck-kettle',
    title: 'Zephyr Gooseneck Kettle',
    brand: 'Zephyr',
    category: 'small-appliances',
    description:
      'An electric gooseneck kettle with a precise, slow pour for filter coffee and green tea, and a dial that ' +
      'sets the water anywhere from 40 to 100 °C.\n\n' +
      'A keep-warm mode holds the temperature for an hour, and the base shows the live reading so you know ' +
      'exactly when to pour.',
    options: [{ title: 'Colour', values: ['Matte Black', 'Stone White', 'Copper'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-ZEP-KTL',
      options: [
        { title: 'Colour', values: ['Matte Black', 'Stone White', 'Copper'], codes: ['BLK', 'WHT', 'CPR'] },
      ],
      price: 279,
      stock: (_, i) => 30 - i * 8,
    }),
    specs: [
      { label: 'Capacity', value: '0.9 L' },
      { label: 'Temperature', value: '40-100 °C, 1 °C steps' },
      { label: 'Power', value: '1200 W' },
      { label: 'Keep warm', value: 'Up to 60 min' },
    ],
    sort_rank: 1212,
    collections: ['new-arrivals'],
    image_count: 3,
    released: '2026-11-11',
  },
  {
    handle: 'zephyr-stick-blender',
    title: 'Zephyr Stick Blender',
    brand: 'Zephyr',
    category: 'small-appliances',
    description:
      'A slim stick blender with a stainless steel shaft that purées soups in the pot and whips up hummus in ' +
      'seconds.\n\n' +
      'Variable speed and a turbo button give you control, and the shaft clicks off for the dishwasher.',
    options: [{ title: 'Colour', values: ['White', 'Graphite'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-ZEP-BLD',
      options: [{ title: 'Colour', values: ['White', 'Graphite'], codes: ['WHT', 'GRP'] }],
      price: 229,
      stock: (_, i) => 20 + i * 4,
    }),
    specs: [
      { label: 'Power', value: '800 W' },
      { label: 'Speeds', value: 'Variable plus turbo' },
      { label: 'Shaft', value: 'Stainless steel, detachable' },
      { label: 'Included', value: 'Whisk and 600 ml beaker' },
    ],
    sort_rank: 1213,
    image_count: 2,
    released: '2026-07-14',
  },
  {
    handle: 'corniche-stand-mixer',
    title: 'Corniche Tilt-Head Stand Mixer',
    brand: 'Corniche',
    category: 'small-appliances',
    description:
      'A die-cast stand mixer with a tilt-up head and a 5 L steel bowl, strong enough for bread dough and ' +
      'gentle enough for meringue.\n\n' +
      'Planetary mixing reaches every corner of the bowl, and the dough hook, flat beater and whisk store neatly ' +
      'inside it.\n\n' +
      'Ten speeds and a soft start keep flour in the bowl, not on the counter.',
    options: [{ title: 'Colour', values: ['Cream', 'Mint', 'Slate'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-COR-MIX',
      options: [{ title: 'Colour', values: ['Cream', 'Mint', 'Slate'], codes: ['CRM', 'MNT', 'SLT'] }],
      price: 1099,
      stock: (_, i) => 7 + i * 3,
    }),
    specs: [
      { label: 'Bowl', value: '5 L stainless steel' },
      { label: 'Power', value: '1000 W' },
      { label: 'Speeds', value: '10 plus pulse' },
      { label: 'Attachments', value: 'Dough hook, flat beater, whisk' },
      { label: 'Body', value: 'Die-cast metal' },
    ],
    sort_rank: 1214,
    sale_percent: 20,
    image_count: 4,
    released: '2026-07-30',
  },
  {
    handle: 'dune-digital-air-fryer',
    title: 'Dune Digital Air Fryer',
    brand: 'Dune & Co',
    category: 'small-appliances',
    description:
      'A digital air fryer that crisps samosas, wings and potato wedges with a spoonful of oil instead of a ' +
      'pan of it.\n\n' +
      'Eight presets and a shake reminder take the guesswork out, and the non-stick basket lifts out for the ' +
      'dishwasher.',
    options: [{ title: 'Volume', values: ['4 L', '6 L'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-DUNE-AF',
      options: [{ title: 'Volume', values: ['4 L', '6 L'], codes: ['4L', '6L'] }],
      price: (v) => (v.Volume === '6 L' ? 499 : 399),
      stock: (_, i) => 26 - i * 10,
    }),
    specs: [
      { label: 'Power', value: '1500 W (4 L), 1700 W (6 L)' },
      { label: 'Temperature', value: '80-200 °C' },
      { label: 'Presets', value: '8' },
      { label: 'Basket', value: 'Non-stick, dishwasher safe' },
    ],
    sort_rank: 1215,
    image_count: 3,
    released: '2026-08-15',
  },
  {
    handle: 'zephyr-burr-coffee-grinder',
    title: 'Zephyr Conical Burr Coffee Grinder',
    brand: 'Zephyr',
    category: 'small-appliances',
    description:
      'A conical burr grinder with 30 settings, from a fine grind for espresso to a coarse one for a cold-brew ' +
      'jug.\n\n' +
      'The timed dose button grinds the same amount every morning, and the low-speed motor keeps beans cool so ' +
      'the flavour stays bright.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'HK-ZEP-GRD', options: [], price: 349, stock: 13 }),
    specs: [
      { label: 'Burrs', value: 'Conical stainless steel' },
      { label: 'Settings', value: '30' },
      { label: 'Bean hopper', value: '250 g' },
    ],
    sort_rank: 1216,
    image_count: 2,
    released: '2026-08-31',
  },
  {
    handle: 'saffron-house-rice-cooker',
    title: 'Saffron House Rice Cooker',
    brand: 'Saffron House',
    category: 'small-appliances',
    description:
      'A rice cooker with settings for long-grain basmati, sticky rice and porridge, plus a tahdig mode that ' +
      'leaves a golden crust at the bottom of the pot.\n\n' +
      'It switches to keep-warm when the rice is done, and the inner pot has a thick non-stick coating that ' +
      'rinses clean.',
    options: [{ title: 'Volume', values: ['1 L', '1.8 L'] }],
    variants: matrixVariants({
      skuPrefix: 'HK-SAF-RC',
      options: [{ title: 'Volume', values: ['1 L', '1.8 L'], codes: ['1L', '18L'] }],
      price: (v) => (v.Volume === '1.8 L' ? 329 : 249),
      stock: (_, i) => 15 + i * 9,
    }),
    specs: [
      { label: 'Capacity', value: '5 cups (1 L), 10 cups (1.8 L)' },
      { label: 'Programmes', value: 'Basmati, sticky, porridge, crust, steam' },
      { label: 'Keep warm', value: 'Automatic, up to 12 h' },
    ],
    sort_rank: 1217,
    image_count: 2,
    released: '2026-09-24',
  },
];
