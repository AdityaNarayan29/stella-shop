import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * grocery (rank 7) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['grocery'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 1 new-arrivals, 0 fully out of stock;
 * SKUs start with GR-. Validate with checkCategory('grocery', products).
 *
 * With the date-pistachio-granola and karak-co-chai-blend fixtures: 19 products (pantry 11, beverages 8), 15 with
 * variants; sale = liwa-farms-sidr-honey, bayt-pantry-aged-basmati-rice; featured = karak-co-cardamom-arabic-coffee;
 * new-arrivals = liwa-farms-hibiscus-infusion; none fully out of stock. 4 of 38 variants have stock 0.
 * All names and copy are invented.
 */
export const products: readonly SeedProduct[] = [
  // ----- pantry -----
  {
    handle: 'liwa-farms-sidr-honey',
    title: 'Liwa Farms Sidr Honey',
    brand: 'Liwa Farms',
    category: 'pantry',
    description:
      'Dark, slow-pouring honey gathered when the sidr trees flower, with a warm caramel depth and a gentle peppery finish.\n\n' +
      'Stir a spoonful into hot milk, drizzle it over warm bread with cream, or simply eat it straight from the jar.\n\n' +
      'The honey is strained but never heated, so it may thicken and crystallise in a cool kitchen; stand the jar in warm water to loosen it.',
    options: [{ title: 'Weight', values: ['250 g', '500 g', '1 kg'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-SIDR',
      options: [{ title: 'Weight', values: ['250 g', '500 g', '1 kg'], codes: ['250', '500', '1KG'] }],
      price: ({ Weight }) => ({ '250 g': 39.5, '500 g': 69.5 })[Weight ?? ''] ?? 124.5,
      stock: ({ Weight }) => ({ '250 g': 40, '500 g': 25 })[Weight ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Type', value: 'Raw, unheated' },
      { label: 'Flavour', value: 'Caramel, lightly peppery' },
      { label: 'Storage', value: 'Room temperature, sealed' },
      { label: 'Shelf life', value: '24 months' },
    ],
    sort_rank: 1701,
    sale_percent: 15,
    image_count: 3,
    released: '2026-01-08',
  },
  {
    handle: 'bayt-pantry-medjool-dates',
    title: 'Bayt Pantry Medjool Dates',
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'Large, soft dates with a fudge-like centre, packed loose in a resealable tray so they stay moist after opening.\n\n' +
      'Serve them with Arabic coffee for guests, stuff them with almonds or cream cheese, or chop them into breakfast oats.',
    options: [{ title: 'Weight', values: ['500 g', '1 kg'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-MEDJ',
      options: [{ title: 'Weight', values: ['500 g', '1 kg'], codes: ['500', '1KG'] }],
      price: ({ Weight }) => (Weight === '500 g' ? 34.5 : 59.5),
      stock: ({ Weight }) => (Weight === '500 g' ? 60 : 35),
    }),
    specs: [
      { label: 'Variety', value: 'Medjool' },
      { label: 'Size grade', value: 'Large' },
      { label: 'Contains', value: 'Dates with stones' },
      { label: 'Storage', value: 'Refrigerate after opening' },
    ],
    sort_rank: 1702,
    image_count: 3,
    released: '2026-01-24',
  },
  {
    handle: 'bayt-pantry-zaatar-blend',
    title: "Bayt Pantry Za'atar Blend",
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'A fragrant blend of wild thyme, toasted sesame and tangy sumac, mixed in small batches so the herbs stay green and lively.\n\n' +
      'Mix it with olive oil and spread it over flatbread before baking, or scatter it over labneh, eggs and roasted vegetables.',
    options: [{ title: 'Weight', values: ['100 g', '250 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-ZAAT',
      options: [{ title: 'Weight', values: ['100 g', '250 g'], codes: ['100', '250'] }],
      price: ({ Weight }) => (Weight === '100 g' ? 12.5 : 24.5),
      stock: ({ Weight }) => (Weight === '100 g' ? 80 : 45),
    }),
    specs: [
      { label: 'Contains', value: 'Thyme, sesame, sumac, salt' },
      { label: 'Allergens', value: 'Sesame' },
      { label: 'Storage', value: 'Cool, dry place' },
    ],
    sort_rank: 1703,
    image_count: 2,
    released: '2026-02-09',
  },
  {
    handle: 'liwa-farms-stone-ground-tahini',
    title: 'Liwa Farms Stone-Ground Tahini',
    brand: 'Liwa Farms',
    category: 'pantry',
    description:
      'Hulled sesame seeds, lightly roasted and ground slowly between stones into a smooth, pourable paste with no added oil.\n\n' +
      'Whisk it with lemon and garlic for a quick sauce, blend it into hummus, or swirl it with date syrup for a simple dessert.\n\n' +
      'Natural separation is normal; stir well before each use.',
    options: [{ title: 'Weight', values: ['300 g', '700 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-TAHI',
      options: [{ title: 'Weight', values: ['300 g', '700 g'], codes: ['300', '700'] }],
      price: ({ Weight }) => (Weight === '300 g' ? 16.5 : 32.5),
      stock: ({ Weight }) => (Weight === '300 g' ? 70 : 40),
    }),
    specs: [
      { label: 'Contains', value: '100% hulled sesame' },
      { label: 'Allergens', value: 'Sesame' },
      { label: 'Texture', value: 'Smooth, pourable' },
      { label: 'Storage', value: 'Room temperature' },
    ],
    sort_rank: 1704,
    image_count: 2,
    released: '2026-02-25',
  },
  {
    handle: 'bayt-pantry-aged-basmati-rice',
    title: 'Bayt Pantry Aged Basmati Rice',
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'Extra-long basmati grains rested for a full year before milling, so they cook up dry, separate and twice their raw length.\n\n' +
      'The everyday rice for biryani, machboos and pilaf: rinse, soak for twenty minutes and steam with a lid on.',
    options: [{ title: 'Weight', values: ['1 kg', '2 kg', '5 kg'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-BASM',
      options: [{ title: 'Weight', values: ['1 kg', '2 kg', '5 kg'], codes: ['1KG', '2KG', '5KG'] }],
      price: ({ Weight }) => ({ '1 kg': 18.5, '2 kg': 34.5 })[Weight ?? ''] ?? 79.5,
      stock: ({ Weight }) => ({ '1 kg': 120, '2 kg': 85 })[Weight ?? ''] ?? 30,
    }),
    specs: [
      { label: 'Grain', value: 'Extra long' },
      { label: 'Aged', value: '12 months' },
      { label: 'Cooking time', value: '15 to 18 min' },
      { label: 'Storage', value: 'Airtight, cool and dry' },
    ],
    sort_rank: 1705,
    sale_percent: 20,
    image_count: 2,
    released: '2026-03-13',
  },
  {
    handle: 'liwa-farms-extra-virgin-olive-oil',
    title: 'Liwa Farms Extra Virgin Olive Oil',
    brand: 'Liwa Farms',
    category: 'pantry',
    description:
      'A cold-pressed oil from early-harvest olives, grassy and bright with a peppery catch at the back of the throat.\n\n' +
      'Keep it for finishing: over hummus, tomato salads and grilled halloumi. The dark glass bottle shields it from light.',
    options: [{ title: 'Volume', values: ['500 ml', '1 L'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-OLIV',
      options: [{ title: 'Volume', values: ['500 ml', '1 L'], codes: ['500ML', '1L'] }],
      price: ({ Volume }) => (Volume === '500 ml' ? 36.5 : 64.5),
      stock: ({ Volume }) => (Volume === '500 ml' ? 55 : 30),
    }),
    specs: [
      { label: 'Grade', value: 'Extra virgin' },
      { label: 'Pressing', value: 'Cold pressed' },
      { label: 'Harvest', value: 'Early season' },
      { label: 'Bottle', value: 'Dark glass' },
    ],
    sort_rank: 1706,
    image_count: 3,
    released: '2026-03-29',
  },
  {
    handle: 'bayt-pantry-saffron-threads',
    title: 'Bayt Pantry Saffron Threads',
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'Whole, deep-red saffron threads, hand-sorted to remove the pale yellow ends, sealed in a small glass jar.\n\n' +
      'Crush a pinch and steep it in warm water or milk for ten minutes before adding it to rice, desserts or tea.',
    options: [{ title: 'Weight', values: ['1 g', '3 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-SAFF',
      options: [{ title: 'Weight', values: ['1 g', '3 g'], codes: ['1G', '3G'] }],
      price: ({ Weight }) => (Weight === '1 g' ? 24.5 : 64.5),
      stock: ({ Weight }) => (Weight === '1 g' ? 30 : 0),
    }),
    specs: [
      { label: 'Grade', value: 'All-red threads' },
      { label: 'Packaging', value: 'Glass jar' },
      { label: 'Storage', value: 'Dark, dry place' },
    ],
    sort_rank: 1707,
    image_count: 2,
    released: '2026-04-14',
  },
  {
    handle: 'bayt-pantry-red-lentils',
    title: 'Bayt Pantry Red Lentils 1 kg',
    brand: 'Bayt Pantry',
    category: 'pantry',
    description:
      'Split red lentils that soften in about fifteen minutes, ready for a weeknight shorbat adas or a quick dal.\n\n' +
      'Machine-cleaned and sorted, so a single rinse is all they need. The pack of three keeps the cupboard stocked through Ramadan.',
    options: [{ title: 'Pack', values: ['Single', 'Pack of 3'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-LENT',
      options: [{ title: 'Pack', values: ['Single', 'Pack of 3'], codes: ['X1', 'X3'] }],
      price: ({ Pack }) => (Pack === 'Single' ? 9.5 : 26.5),
      stock: ({ Pack }) => (Pack === 'Single' ? 150 : 60),
    }),
    specs: [
      { label: 'Weight', value: '1 kg per pack' },
      { label: 'Type', value: 'Split red lentils' },
      { label: 'Cooking time', value: 'About 15 min' },
    ],
    sort_rank: 1708,
    image_count: 2,
    released: '2026-04-30',
  },
  {
    handle: 'liwa-farms-roasted-mixed-nuts',
    title: 'Liwa Farms Roasted Mixed Nuts',
    brand: 'Liwa Farms',
    category: 'pantry',
    description:
      'Almonds, cashews, pistachios and hazelnuts, dry-roasted in small batches and finished with a light pinch of sea salt.\n\n' +
      'Set out a bowl for visitors, pack a handful for the school run, or chop them over salads and rice.',
    options: [{ title: 'Weight', values: ['250 g', '500 g', '1 kg'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-NUTS',
      options: [{ title: 'Weight', values: ['250 g', '500 g', '1 kg'], codes: ['250', '500', '1KG'] }],
      price: ({ Weight }) => ({ '250 g': 29.5, '500 g': 54.5 })[Weight ?? ''] ?? 99.5,
      stock: ({ Weight }) => ({ '250 g': 65, '500 g': 40 })[Weight ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Contains', value: 'Almonds, cashews, pistachios, hazelnuts' },
      { label: 'Roast', value: 'Dry roasted, lightly salted' },
      { label: 'Allergens', value: 'Tree nuts' },
      { label: 'Packaging', value: 'Resealable pouch' },
    ],
    sort_rank: 1709,
    image_count: 3,
    released: '2026-05-16',
  },
  {
    handle: 'liwa-farms-rose-water',
    title: 'Liwa Farms Rose Water 250 ml',
    brand: 'Liwa Farms',
    category: 'pantry',
    description:
      'Steam-distilled from fresh rose petals, with a clean floral scent that stays soft rather than perfumed.\n\n' +
      'A few drops lift rice pudding, syrups for luqaimat and summer lemonade. Shake gently before use.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'GR-LIWA-ROSE-250', options: [], price: 14.5, stock: 75 }),
    specs: [
      { label: 'Volume', value: '250 ml' },
      { label: 'Method', value: 'Steam distilled' },
      { label: 'Use', value: 'Desserts, syrups, drinks' },
    ],
    sort_rank: 1710,
    image_count: 2,
    released: '2026-06-01',
  },
  // ----- beverages -----
  {
    handle: 'karak-co-cardamom-arabic-coffee',
    title: 'Karak Co. Cardamom Arabic Coffee',
    brand: 'Karak Co.',
    category: 'beverages',
    description:
      'Lightly roasted coffee beans ground with green cardamom and a hint of clove, the golden brew poured for guests at home.\n\n' +
      'Simmer two spoonfuls in a dallah for ten minutes, let it settle, and serve in small cups with dates.\n\n' +
      'The ground blend comes in a foil-lined tin with a tight lid to keep the cardamom fresh.',
    options: [{ title: 'Weight', values: ['250 g', '500 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-KARAK-ARAB',
      options: [{ title: 'Weight', values: ['250 g', '500 g'], codes: ['250', '500'] }],
      price: ({ Weight }) => (Weight === '250 g' ? 28.5 : 49.5),
      stock: ({ Weight }) => (Weight === '250 g' ? 90 : 50),
    }),
    specs: [
      { label: 'Roast', value: 'Light' },
      { label: 'Spices', value: 'Cardamom, clove' },
      { label: 'Grind', value: 'Medium' },
      { label: 'Packaging', value: 'Lidded tin' },
    ],
    sort_rank: 1711,
    collections: ['featured'],
    image_count: 4,
    released: '2026-06-17',
  },
  {
    handle: 'karak-co-instant-karak-sachets',
    title: 'Karak Co. Instant Karak Sachets',
    brand: 'Karak Co.',
    category: 'beverages',
    description:
      'Spiced milk tea in a single-serve sachet: strong black tea, cardamom, milk powder and sugar, ready in a mug of hot water.\n\n' +
      'Keep a box at the office or in the car for a sweet, creamy cup whenever the afternoon slump arrives.',
    options: [{ title: 'Pack', values: ['10 sachets', '20 sachets', '40 sachets'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-KARAK-INST',
      options: [
        { title: 'Pack', values: ['10 sachets', '20 sachets', '40 sachets'], codes: ['10', '20', '40'] },
      ],
      price: ({ Pack }) => ({ '10 sachets': 14.5, '20 sachets': 26.5 })[Pack ?? ''] ?? 48.5,
      stock: ({ Pack }) => ({ '10 sachets': 110, '20 sachets': 70 })[Pack ?? ''] ?? 0,
    }),
    specs: [
      { label: 'Serving', value: '1 sachet per 150 ml water' },
      { label: 'Contains', value: 'Black tea, milk powder, sugar, cardamom' },
      { label: 'Allergens', value: 'Milk' },
    ],
    sort_rank: 1712,
    image_count: 3,
    released: '2026-07-03',
  },
  {
    handle: 'karak-co-breakfast-black-tea',
    title: 'Karak Co. Breakfast Black Tea',
    brand: 'Karak Co.',
    category: 'beverages',
    description:
      'A brisk, malty loose-leaf black tea with small, rolled leaves that brew a deep amber cup in three minutes.\n\n' +
      'It stands up to milk and sugar, and it is the base to reach for when you boil your own karak with whole spices.',
    options: [{ title: 'Weight', values: ['250 g', '500 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-KARAK-BKFT',
      options: [{ title: 'Weight', values: ['250 g', '500 g'], codes: ['250', '500'] }],
      price: ({ Weight }) => (Weight === '250 g' ? 19.5 : 34.5),
      stock: ({ Weight }) => (Weight === '250 g' ? 85 : 45),
    }),
    specs: [
      { label: 'Type', value: 'Loose leaf black tea' },
      { label: 'Leaf', value: 'Small rolled' },
      { label: 'Brew', value: '3 to 4 min at 100 °C' },
    ],
    sort_rank: 1713,
    image_count: 2,
    released: '2026-07-19',
  },
  {
    handle: 'liwa-farms-hibiscus-infusion',
    title: 'Liwa Farms Hibiscus Infusion',
    brand: 'Liwa Farms',
    category: 'beverages',
    description:
      'Whole dried hibiscus calyces that steep into a ruby-red, pleasantly tart drink with no caffeine at all.\n\n' +
      'Pour it hot with a little honey on cool evenings, or brew it strong, sweeten it and chill it over ice for summer.',
    options: [{ title: 'Weight', values: ['100 g', '250 g'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-HIBI',
      options: [{ title: 'Weight', values: ['100 g', '250 g'], codes: ['100', '250'] }],
      price: ({ Weight }) => (Weight === '100 g' ? 15.5 : 32.5),
      stock: ({ Weight }) => (Weight === '100 g' ? 60 : 35),
    }),
    specs: [
      { label: 'Contains', value: 'Dried hibiscus calyces' },
      { label: 'Caffeine', value: 'None' },
      { label: 'Brew', value: '5 to 8 min, hot or cold' },
    ],
    sort_rank: 1714,
    collections: ['new-arrivals'],
    image_count: 3,
    released: '2026-11-08',
  },
  {
    handle: 'bayt-pantry-single-origin-ground-coffee',
    title: 'Bayt Pantry Single-Origin Ground Coffee',
    brand: 'Bayt Pantry',
    category: 'beverages',
    description:
      'Highland arabica beans from a single growing region, medium roasted for notes of dark chocolate, red berries and toasted almond.\n\n' +
      'Ground for filter and pour-over brewers; for a French press, steep it a minute longer.',
    options: [{ title: 'Weight', values: ['250 g', '1 kg'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-BAYT-COFF',
      options: [{ title: 'Weight', values: ['250 g', '1 kg'], codes: ['250', '1KG'] }],
      price: ({ Weight }) => (Weight === '250 g' ? 42.5 : 118.5),
      stock: ({ Weight }) => (Weight === '250 g' ? 50 : 20),
    }),
    specs: [
      { label: 'Bean', value: '100% arabica' },
      { label: 'Roast', value: 'Medium' },
      { label: 'Grind', value: 'Filter' },
      { label: 'Tasting notes', value: 'Dark chocolate, red berries, almond' },
    ],
    sort_rank: 1715,
    image_count: 3,
    released: '2026-08-04',
  },
  {
    handle: 'liwa-farms-mint-green-tea',
    title: 'Liwa Farms Mint Green Tea',
    brand: 'Liwa Farms',
    category: 'beverages',
    description:
      'Gunpowder green tea blended with dried spearmint leaves in unbleached, string-free bags.\n\n' +
      'Brew one bag for two minutes for a fresh, gently sweet cup after a heavy meal, or add a sprig of fresh mint for extra lift.',
    options: [{ title: 'Pack', values: ['20 bags', '50 bags'] }],
    variants: matrixVariants({
      skuPrefix: 'GR-LIWA-MINT',
      options: [{ title: 'Pack', values: ['20 bags', '50 bags'], codes: ['20', '50'] }],
      price: ({ Pack }) => (Pack === '20 bags' ? 13.5 : 29.5),
      stock: ({ Pack }) => (Pack === '20 bags' ? 95 : 55),
    }),
    specs: [
      { label: 'Contains', value: 'Green tea, spearmint' },
      { label: 'Bags', value: 'Unbleached, string-free' },
      { label: 'Brew', value: '2 min at 80 °C' },
    ],
    sort_rank: 1716,
    image_count: 2,
    released: '2026-08-20',
  },
  {
    handle: 'karak-co-ginger-lemon-tea',
    title: 'Karak Co. Ginger & Lemon Tea',
    brand: 'Karak Co.',
    category: 'beverages',
    description:
      'Chunky pieces of dried ginger and lemon peel with a little black tea, for a warming cup with a clean citrus finish.\n\n' +
      'Steep a spoonful for five minutes and sweeten with honey; it is a favourite on cooler winter nights.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'GR-KARAK-GING-150', options: [], price: 18.5, stock: 65 }),
    specs: [
      { label: 'Weight', value: '150 g' },
      { label: 'Contains', value: 'Black tea, ginger, lemon peel' },
      { label: 'Brew', value: '5 min at 100 °C' },
    ],
    sort_rank: 1717,
    image_count: 2,
    released: '2026-09-05',
  },
];
