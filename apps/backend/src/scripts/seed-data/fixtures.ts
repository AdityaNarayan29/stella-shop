import type { SeedProduct } from './types';

/**
 * The 10 fixture products from contracts/seed.md, exactly as the table defines them. E2E depends on these handles,
 * options, prices and stock; never change them. All copy is original.
 */
export const FIXTURES: readonly SeedProduct[] = [
  {
    handle: 'aurora-x5-smartphone',
    title: 'Aurora X5 Smartphone',
    brand: 'Aurora',
    category: 'smartphones',
    description:
      'A slim phone with a bright 6.5-inch display that stays readable in midday sun.\n\n' +
      'The dual camera handles night scenes well, and the battery comfortably lasts a full day.',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Midnight', 'Sand'] },
    ],
    variants: [
      { options: { Storage: '128 GB', Colour: 'Midnight' }, sku: 'AUR-X5-128-MID', price: 1899, stock: 20 },
      { options: { Storage: '128 GB', Colour: 'Sand' }, sku: 'AUR-X5-128-SND', price: 1899, stock: 20 },
      { options: { Storage: '256 GB', Colour: 'Midnight' }, sku: 'AUR-X5-256-MID', price: 2199, stock: 5 },
      { options: { Storage: '256 GB', Colour: 'Sand' }, sku: 'AUR-X5-256-SND', price: 2199, stock: 0 },
    ],
    specs: [
      { label: 'Display', value: '6.5-inch OLED, 120 Hz' },
      { label: 'Camera', value: '50 MP main, 12 MP ultra-wide' },
      { label: 'Battery', value: '4,800 mAh' },
      { label: 'Dual SIM', value: 'Yes (nano + eSIM)' },
    ],
    sort_rank: 10,
    collections: ['featured'],
    image_count: 4,
    released: '2026-06-03',
  },
  {
    handle: 'halo-buds-pro',
    title: 'Halo Buds Pro',
    brand: 'Halo Audio',
    category: 'audio',
    description:
      'Wireless earbuds with active noise cancelling that quiets the hum of a busy metro carriage.\n\n' +
      'A pocket-sized case adds three more charges, and the soft tips come in three sizes.',
    options: [],
    variants: [{ options: {}, sku: 'HALO-BUDS-PRO', price: 349, stock: 40 }],
    specs: [
      { label: 'Noise cancelling', value: 'Active, with transparency mode' },
      { label: 'Battery', value: '7 h buds, 28 h with case' },
      { label: 'Water resistance', value: 'IPX4' },
    ],
    sort_rank: 20,
    collections: ['featured'],
    sale_percent: 20,
    image_count: 3,
    released: '2026-06-06',
  },
  {
    handle: 'sahara-linen-shirt',
    title: 'Sahara Linen Shirt',
    brand: 'Sahara Thread',
    category: 'men',
    description:
      'A relaxed shirt in breathable linen, cut for warm evenings and long summer days.\n\n' +
      'Mother-of-pearl buttons and a soft collar keep it smart enough for dinner out.',
    options: [
      { title: 'Size', values: ['S', 'M', 'L', 'XL'] },
      { title: 'Colour', values: ['White', 'Olive'] },
    ],
    variants: ['S', 'M', 'L', 'XL'].flatMap((size) =>
      ['White', 'Olive'].map((colour) => ({
        options: { Size: size, Colour: colour },
        sku: `SAH-LIN-${size}-${colour === 'White' ? 'WHT' : 'OLV'}`,
        price: 129,
        stock: 10,
      })),
    ),
    specs: [
      { label: 'Material', value: '100% linen' },
      { label: 'Fit', value: 'Relaxed' },
      { label: 'Care', value: 'Machine wash cold' },
    ],
    sort_rank: 30,
    collections: ['new-arrivals'],
    image_count: 2,
    released: '2026-06-09',
  },
  {
    handle: 'dune-cast-iron-pan',
    title: 'Dune Cast Iron Pan 28 cm',
    brand: 'Dune & Co',
    category: 'cookware',
    description:
      'A pre-seasoned cast iron pan that holds heat evenly for searing, roasting and baking flatbreads.\n\n' +
      'It works on gas, induction and in the oven, and improves with every use.',
    options: [],
    variants: [{ options: {}, sku: 'DUNE-CI-PAN-28', price: 189, stock: 25 }],
    specs: [
      { label: 'Diameter', value: '28 cm' },
      { label: 'Material', value: 'Cast iron, pre-seasoned' },
      { label: 'Hob types', value: 'Gas, electric, induction, oven' },
    ],
    sort_rank: 40,
    collections: ['featured'],
    image_count: 3,
    released: '2026-06-12',
  },
  {
    handle: 'oud-noir-eau-de-parfum',
    title: 'Oud Noir Eau de Parfum',
    brand: 'Oud Noir',
    category: 'fragrance',
    description:
      'A warm, smoky blend of oud and amber, lifted by a hint of saffron.\n\n' +
      'It opens bright, settles into soft woods and lasts well into the evening.',
    options: [{ title: 'Volume', values: ['50 ml', '100 ml'] }],
    variants: [
      { options: { Volume: '50 ml' }, sku: 'OUD-NOIR-EDP-50', price: 245, stock: 30 },
      { options: { Volume: '100 ml' }, sku: 'OUD-NOIR-EDP-100', price: 395, stock: 12 },
    ],
    specs: [
      { label: 'Concentration', value: 'Eau de parfum' },
      { label: 'Notes', value: 'Oud, amber, saffron' },
      { label: 'Family', value: 'Woody oriental' },
    ],
    sort_rank: 50,
    collections: ['new-arrivals'],
    sale_percent: 15,
    image_count: 3,
    released: '2026-06-15',
  },
  {
    handle: 'little-falcon-building-set',
    title: 'Little Falcon Building Set',
    brand: 'Little Falcon',
    category: 'toys',
    description:
      'A 420-piece building set for building a desert fort, a dhow or anything else young builders imagine.\n\n' +
      'Pieces are large enough for small hands and come in a sturdy storage tub.',
    options: [],
    variants: [{ options: {}, sku: 'LF-BUILD-420', price: 159, stock: 18 }],
    specs: [
      { label: 'Pieces', value: '420' },
      { label: 'Age', value: '6 years and up' },
      { label: 'Storage', value: 'Tub with lid' },
    ],
    sort_rank: 60,
    image_count: 2,
    released: '2026-06-18',
  },
  {
    handle: 'marina-yoga-mat',
    title: 'Marina Yoga Mat',
    brand: 'Marina Active',
    category: 'fitness',
    description:
      'A 6 mm mat with a grippy surface that stays put even in a warm studio.\n\n' +
      'It rolls up light with a carry strap, ready for a session on the beach.',
    options: [{ title: 'Colour', values: ['Sea Blue', 'Sand', 'Charcoal'] }],
    variants: [
      { options: { Colour: 'Sea Blue' }, sku: 'MAR-YOGA-BLU', price: 99, stock: 3 },
      { options: { Colour: 'Sand' }, sku: 'MAR-YOGA-SND', price: 99, stock: 8 },
      { options: { Colour: 'Charcoal' }, sku: 'MAR-YOGA-CHR', price: 99, stock: 8 },
    ],
    specs: [
      { label: 'Thickness', value: '6 mm' },
      { label: 'Size', value: '183 × 61 cm' },
      { label: 'Material', value: 'Natural rubber' },
    ],
    sort_rank: 70,
    collections: ['new-arrivals'],
    image_count: 3,
    released: '2026-06-21',
  },
  {
    handle: 'date-pistachio-granola',
    title: 'Date & Pistachio Granola 500 g',
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'Crunchy oat clusters baked with chopped dates, pistachios and a little honey.\n\n' +
      'Great with yoghurt or cold milk, or by the handful as an afternoon snack.',
    options: [],
    variants: [{ options: {}, sku: 'BAYT-GRAN-DP-500', price: 32, stock: 100 }],
    specs: [
      { label: 'Weight', value: '500 g' },
      { label: 'Contains', value: 'Oats, nuts, honey' },
      { label: 'Storage', value: 'Cool, dry place' },
    ],
    sort_rank: 80,
    image_count: 2,
    released: '2026-06-24',
  },
  {
    handle: 'zephyr-desk-fan',
    title: 'Zephyr Quiet Desk Fan',
    brand: 'Zephyr',
    category: 'small-appliances',
    description:
      'A compact desk fan with three speeds and a whisper-quiet motor for the home office.\n\n' +
      'The head tilts and oscillates, and it runs from USB-C.',
    options: [{ title: 'Colour', values: ['White', 'Black'] }],
    variants: [
      { options: { Colour: 'White' }, sku: 'ZEP-FAN-WHT', price: 149, stock: 0 },
      { options: { Colour: 'Black' }, sku: 'ZEP-FAN-BLK', price: 149, stock: 0 },
    ],
    specs: [
      { label: 'Speeds', value: '3' },
      { label: 'Power', value: 'USB-C, 5 V' },
      { label: 'Noise', value: 'Under 30 dB on low' },
    ],
    sort_rank: 90,
    image_count: 2,
    released: '2026-06-27',
  },
  {
    handle: 'karak-co-chai-blend',
    title: 'Karak Chai Blend 250 g',
    brand: 'Karak Co.',
    category: 'beverages',
    description:
      'Strong black tea blended with cardamom and a touch of saffron for a rich, milky karak.\n\n' +
      'Simmer with evaporated milk and sugar for the classic roadside cup at home.',
    options: [],
    variants: [{ options: {}, sku: 'KARAK-CHAI-250', price: 29, stock: 50 }],
    specs: [
      { label: 'Weight', value: '250 g' },
      { label: 'Spices', value: 'Cardamom, saffron' },
      { label: 'Type', value: 'Loose leaf' },
    ],
    sort_rank: 100,
    image_count: 2,
    released: '2026-06-30',
  },
];
