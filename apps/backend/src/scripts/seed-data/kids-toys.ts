import { type MatrixOption, matrixVariants, type VariantValues } from './helpers';
import type { SeedProduct } from './types';

/**
 * kids-toys (rank 5) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['kids-toys'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 1 new-arrivals, 0 fully out of stock;
 * SKUs start with KT-. Validate with checkCategory('kids-toys', products).
 */

/**
 * Stock per variant: 0 for each listed option combination (values joined with "/" in option order, e.g. "Large/Cream"),
 * otherwise a deterministic 5-30 from the variant's position.
 */
function stockExcept(...soldOut: string[]): (values: VariantValues, index: number) => number {
  return (values, index) =>
    soldOut.includes(Object.values(values).join('/')) ? 0 : 5 + ((index * 7 + 9) % 26);
}

/** Option definitions for SeedProduct.options (titles and values in display order). */
function optionsOf(matrix: readonly MatrixOption[]): SeedProduct['options'] {
  return matrix.map((o) => ({ title: o.title, values: [...o.values] }));
}

const colour = (values: string[], codes: string[]): MatrixOption => ({ title: 'Colour', values, codes });
const size = (values: string[], codes: string[]): MatrixOption => ({ title: 'Size', values, codes });
const pack = (values: string[], codes: string[]): MatrixOption => ({ title: 'Pack', values, codes });

// --- toys ------------------------------------------------------------------------------------------------------

const trainOptions = [size(['Starter, 24 pieces', 'Grand, 48 pieces'], ['24', '48'])];
const tilesOptions = [pack(['32 tiles', '64 tiles', '100 tiles'], ['32', '64', '100'])];
const kiteOptions = [colour(['Sunset', 'Lagoon', 'Palm'], ['SUN', 'LAG', 'PLM'])];
const camelOptions = [size(['Small', 'Large'], ['S', 'L']), colour(['Sand', 'Cream'], ['SND', 'CRM'])];
const buggyOptions = [colour(['Red', 'Teal', 'Yellow'], ['RED', 'TEA', 'YEL'])];
const puzzleOptions = [size(['100 pieces', '250 pieces'], ['100', '250'])];
const kitchenOptions = [colour(['Mint', 'Coral'], ['MNT', 'CRL'])];
const bubbleOptions = [pack(['2 wands', '4 wands'], ['2', '4'])];

// --- baby-care -------------------------------------------------------------------------------------------------

const swaddleOptions = [pack(['2 pack', '4 pack'], ['2', '4']), colour(['Sage', 'Sand'], ['SAG', 'SND'])];
const sleepsuitOptions = [
  size(['0-3 months', '3-6 months', '6-12 months'], ['03M', '36M', '612M']),
  colour(['White', 'Sky'], ['WHT', 'SKY']),
];
const feedingOptions = [colour(['Sage', 'Blush', 'Stone'], ['SAG', 'BLS', 'STN'])];
const towelOptions = [colour(['Lemon', 'Sky', 'Blush'], ['LEM', 'SKY', 'BLS'])];
const gymOptions = [colour(['Desert', 'Ocean'], ['DES', 'OCN'])];
const changingBagOptions = [colour(['Black', 'Olive'], ['BLK', 'OLV'])];
const teetherOptions = [pack(['3 pack', '6 pack'], ['3', '6'])];

export const products: readonly SeedProduct[] = [
  {
    handle: 'little-falcon-wooden-train-set',
    title: 'Little Falcon Wooden Train Set',
    brand: 'Little Falcon',
    category: 'toys',
    description:
      'A beechwood train set with curved and straight track, a small station and a locomotive that pulls three carriages by magnetic couplings.\n\n' +
      'Every piece is sanded smooth and finished with water-based paint, and the track joins fit together firmly enough for a toddler to build alone.\n\n' +
      'The Grand set doubles the track and adds a bridge and a level crossing.',
    options: optionsOf(trainOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-LF-TRN',
      options: trainOptions,
      price: (v) => (v.Size === 'Grand, 48 pieces' ? 199 : 129),
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '3 years and up' },
      { label: 'Material', value: 'Beechwood, water-based paint' },
      { label: 'Track length', value: '2.4 m (Starter), 4.8 m (Grand)' },
      { label: 'Couplings', value: 'Magnetic' },
    ],
    sort_rank: 1501,
    image_count: 3,
    released: '2026-01-06',
  },
  {
    handle: 'little-falcon-magnetic-tiles',
    title: 'Little Falcon Magnetic Tiles',
    brand: 'Little Falcon',
    category: 'toys',
    description:
      'Translucent squares and triangles with magnets sealed into every edge, so towers, domes and wind towers click together in seconds.\n\n' +
      'Hold a finished build up to the window and the coloured panels throw soft light across the floor. The tiles wipe clean and stack flat in their box.',
    options: optionsOf(tilesOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-LF-MAG',
      options: tilesOptions,
      price: (v) => ({ '32 tiles': 119, '64 tiles': 199, '100 tiles': 289 })[v.Pack ?? ''] ?? 119,
      stock: stockExcept('100 tiles'),
    }),
    specs: [
      { label: 'Age range', value: '3 years and up' },
      { label: 'Shapes', value: 'Squares and triangles' },
      { label: 'Material', value: 'BPA-free plastic, sealed magnets' },
      { label: 'Storage', value: 'Flat-pack box' },
    ],
    sort_rank: 1502,
    collections: ['featured'],
    image_count: 4,
    released: '2026-01-22',
  },
  {
    handle: 'starling-play-dune-kite',
    title: 'Starling Play Dune Kite',
    brand: 'Starling Play',
    category: 'toys',
    description:
      'A single-line delta kite that lifts in a light sea breeze and stays steady when the wind picks up in the afternoon.\n\n' +
      'The ripstop sail and fibreglass spars survive sandy landings, and the 30 m line winds onto a handle grip sized for younger flyers.',
    options: optionsOf(kiteOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-SP-KIT',
      options: kiteOptions,
      price: 59,
      stock: stockExcept('Palm'),
    }),
    specs: [
      { label: 'Age range', value: '5 years and up' },
      { label: 'Wingspan', value: '120 cm' },
      { label: 'Sail', value: 'Ripstop polyester' },
      { label: 'Line', value: '30 m on a handle grip' },
    ],
    sort_rank: 1503,
    image_count: 2,
    released: '2026-02-07',
  },
  {
    handle: 'starling-play-plush-camel',
    title: 'Starling Play Plush Camel',
    brand: 'Starling Play',
    category: 'toys',
    description:
      'A soft, floppy-legged camel with a stitched smile, long lashes and a single hump that makes a perfect pillow on long car journeys.\n\n' +
      'The embroidered eyes have no small parts to come loose, and the whole camel goes in the washing machine on a gentle cycle.',
    options: optionsOf(camelOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-SP-CML',
      options: camelOptions,
      price: (v) => (v.Size === 'Large' ? 99 : 69),
      stock: stockExcept('Large/Cream'),
    }),
    specs: [
      { label: 'Age range', value: 'From birth' },
      { label: 'Height', value: '25 cm (Small), 45 cm (Large)' },
      { label: 'Fabric', value: 'Polyester plush' },
      { label: 'Care', value: 'Machine washable at 30 °C' },
    ],
    sort_rank: 1504,
    image_count: 3,
    released: '2026-02-23',
  },
  {
    handle: 'oasis-kids-double-art-easel',
    title: 'Oasis Kids Double Art Easel',
    brand: 'Oasis Kids',
    category: 'toys',
    description:
      'A fold-flat easel with a chalkboard on one side and a magnetic whiteboard on the other, so two artists can work at once.\n\n' +
      'A paper roll feeds over the top for painting days, and the fabric trays underneath keep brushes, chalk and pens off the floor.',
    options: [],
    variants: [{ options: {}, sku: 'KT-OK-EASEL', price: 229, stock: 12 }],
    specs: [
      { label: 'Age range', value: '3 years and up' },
      { label: 'Height', value: 'Adjustable, 95-120 cm' },
      { label: 'Surfaces', value: 'Chalkboard and magnetic whiteboard' },
      { label: 'Includes', value: 'Paper roll, chalk, 4 markers' },
    ],
    sort_rank: 1505,
    image_count: 3,
    released: '2026-03-11',
  },
  {
    handle: 'starling-play-desert-buggy',
    title: 'Starling Play Desert Buggy',
    brand: 'Starling Play',
    category: 'toys',
    description:
      'A remote-control buggy with chunky tyres and sprung suspension that handles sand, grass and the hallway carpet.\n\n' +
      'The rechargeable battery gives around 25 minutes of driving, and the two-speed switch keeps it gentle for first-time drivers.',
    options: optionsOf(buggyOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-SP-BGY',
      options: buggyOptions,
      price: 189,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '6 years and up' },
      { label: 'Run time', value: 'About 25 minutes per charge' },
      { label: 'Range', value: 'Up to 40 m' },
      { label: 'Charging', value: 'USB-C, cable included' },
    ],
    sort_rank: 1506,
    sale_percent: 15,
    image_count: 4,
    released: '2026-03-27',
  },
  {
    handle: 'little-falcon-souk-jigsaw',
    title: 'Little Falcon Souk Jigsaw',
    brand: 'Little Falcon',
    category: 'toys',
    description:
      'An illustrated jigsaw of a busy market lane, full of spice sacks, lanterns, cats on rooftops and small details to spot.\n\n' +
      'Thick recycled board pieces press together snugly, and a fold-out poster of the finished picture helps younger puzzlers along.',
    options: optionsOf(puzzleOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-LF-JIG',
      options: puzzleOptions,
      price: (v) => (v.Size === '250 pieces' ? 69 : 49),
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '5 years and up (100), 8 years and up (250)' },
      { label: 'Finished size', value: '48 × 34 cm' },
      { label: 'Material', value: 'Recycled board' },
    ],
    sort_rank: 1507,
    image_count: 2,
    released: '2026-04-12',
  },
  {
    handle: 'oasis-kids-corner-play-kitchen',
    title: 'Oasis Kids Corner Play Kitchen',
    brand: 'Oasis Kids',
    category: 'toys',
    description:
      'A wooden corner kitchen with a hob that clicks, an oven with a see-through door, a sink and a shelf for pretend groceries.\n\n' +
      'The L shape tucks neatly into a room corner while giving two cooks space to work side by side.\n\n' +
      'It ships with a pan, a pot and four utensils; play food is sold separately.',
    options: optionsOf(kitchenOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-OK-KIT',
      options: kitchenOptions,
      price: 449,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '3 years and up' },
      { label: 'Dimensions', value: '90 × 60 × 95 cm' },
      { label: 'Material', value: 'MDF and pine' },
      { label: 'Assembly', value: 'Required, about 60 minutes' },
    ],
    sort_rank: 1508,
    sale_percent: 20,
    image_count: 4,
    released: '2026-04-28',
  },
  {
    handle: 'starling-play-giant-bubble-kit',
    title: 'Starling Play Giant Bubble Kit',
    brand: 'Starling Play',
    category: 'toys',
    description:
      'Cotton-rope wands and a concentrate that mixes into two litres of bubble solution for bubbles longer than a child is tall.\n\n' +
      'The wands pack into a drawstring bag with the bottle, ready for the park or the beach.',
    options: optionsOf(bubbleOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-SP-BUB',
      options: bubbleOptions,
      price: (v) => (v.Pack === '4 wands' ? 59 : 39),
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '4 years and up' },
      { label: 'Solution', value: 'Concentrate, makes 2 litres' },
      { label: 'Wand length', value: '45 cm' },
    ],
    sort_rank: 1509,
    image_count: 2,
    released: '2026-05-14',
  },
  {
    handle: 'little-falcon-marble-run-tower',
    title: 'Little Falcon Marble Run Tower',
    brand: 'Little Falcon',
    category: 'toys',
    description:
      'Ninety interlocking pieces of chutes, funnels, spinners and a lift wheel that build into towers up to a metre tall.\n\n' +
      'An illustrated booklet walks through twelve starter layouts before young engineers start inventing their own.',
    options: [],
    variants: [{ options: {}, sku: 'KT-LF-MRB', price: 179, stock: 9 }],
    specs: [
      { label: 'Age range', value: '5 years and up' },
      { label: 'Pieces', value: '90, plus 30 glass marbles' },
      { label: 'Maximum height', value: 'About 1 m' },
      { label: 'Warning', value: 'Small parts, not for under 3 years' },
    ],
    sort_rank: 1510,
    image_count: 3,
    released: '2026-05-30',
  },
  {
    handle: 'oasis-kids-muslin-swaddles',
    title: 'Oasis Kids Muslin Swaddles',
    brand: 'Oasis Kids',
    category: 'baby-care',
    description:
      'Large, airy cotton muslin squares that work as a swaddle, a light blanket, a nursing cover or a sunshade over the pram.\n\n' +
      'They get softer with every wash and dry quickly on the line, which matters when you are on your third one of the day.',
    options: optionsOf(swaddleOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-OK-SWD',
      options: swaddleOptions,
      price: (v) => (v.Pack === '4 pack' ? 139 : 79),
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Size', value: '120 × 120 cm' },
      { label: 'Material', value: '100% cotton muslin' },
      { label: 'Care', value: 'Machine washable at 40 °C' },
    ],
    sort_rank: 1511,
    image_count: 2,
    released: '2026-06-23',
  },
  {
    handle: 'oasis-kids-bamboo-sleepsuit',
    title: 'Oasis Kids Bamboo Sleepsuit',
    brand: 'Oasis Kids',
    category: 'baby-care',
    description:
      'A two-way zip sleepsuit in breathable bamboo jersey that stays cool through warm nights and gentle on sensitive skin.\n\n' +
      'Fold-over cuffs cover hands on the smallest sizes, and the zip opens from the bottom for quick night-time changes.',
    options: optionsOf(sleepsuitOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-OK-SLP',
      options: sleepsuitOptions,
      price: 89,
      stock: stockExcept('6-12 months/Sky'),
    }),
    specs: [
      { label: 'Material', value: '95% bamboo viscose, 5% elastane' },
      { label: 'Fastening', value: 'Two-way zip' },
      { label: 'Cuffs', value: 'Fold-over on 0-3 and 3-6 months' },
      { label: 'Care', value: 'Machine washable at 30 °C' },
    ],
    sort_rank: 1512,
    image_count: 3,
    released: '2026-07-09',
  },
  {
    handle: 'oasis-kids-folding-bath-tub',
    title: 'Oasis Kids Folding Bath Tub',
    brand: 'Oasis Kids',
    category: 'baby-care',
    description:
      'A collapsible baby bath with a soft-touch newborn sling and non-slip feet that grip the shower tray or a countertop.\n\n' +
      'It folds to 9 cm deep for storage, and a temperature strip on the side changes colour when the water is too warm.',
    options: [],
    variants: [{ options: {}, sku: 'KT-OK-BATH', price: 119, stock: 14 }],
    specs: [
      { label: 'Age range', value: 'From birth to 24 months' },
      { label: 'Folded depth', value: '9 cm' },
      { label: 'Includes', value: 'Newborn sling, drain plug' },
      { label: 'Material', value: 'BPA-free plastic, TPE' },
    ],
    sort_rank: 1513,
    image_count: 2,
    released: '2026-07-25',
  },
  {
    handle: 'little-falcon-silicone-feeding-set',
    title: 'Little Falcon Silicone Feeding Set',
    brand: 'Little Falcon',
    category: 'baby-care',
    description:
      'A suction plate, a lidded bowl, a soft-tipped spoon and a sippy cup in food-grade silicone, made for the first months of solids.\n\n' +
      'The plate grips the high-chair tray firmly, and everything goes in the dishwasher, the microwave and the freezer.',
    options: optionsOf(feedingOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-LF-FED',
      options: feedingOptions,
      price: 79,
      stock: stockExcept('Stone'),
    }),
    specs: [
      { label: 'Age range', value: '6 months and up' },
      { label: 'Pieces', value: 'Plate, bowl with lid, spoon, cup' },
      { label: 'Material', value: 'Food-grade silicone' },
      { label: 'Care', value: 'Dishwasher and microwave safe' },
    ],
    sort_rank: 1514,
    image_count: 3,
    released: '2026-08-10',
  },
  {
    handle: 'oasis-kids-hooded-towel',
    title: 'Oasis Kids Hooded Towel',
    brand: 'Oasis Kids',
    category: 'baby-care',
    description:
      'A thick terry towel with a hood that keeps little heads warm straight out of the bath, finished with two embroidered ears.\n\n' +
      'It is generous enough to wrap a toddler completely and still fits babies snugly in the first months.',
    options: optionsOf(towelOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-OK-TWL',
      options: towelOptions,
      price: 59,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Size', value: '90 × 90 cm' },
      { label: 'Material', value: '100% cotton terry, 450 gsm' },
      { label: 'Care', value: 'Machine washable at 40 °C' },
    ],
    sort_rank: 1515,
    image_count: 2,
    released: '2026-08-26',
  },
  {
    handle: 'starling-play-activity-gym',
    title: 'Starling Play Activity Gym',
    brand: 'Starling Play',
    category: 'baby-care',
    description:
      'A padded play mat under two crossing arches hung with a mirror, a rattle, a crinkle star and a teether to bat and reach for.\n\n' +
      'The arches unclip as baby grows, turning the gym into a tummy-time mat with a raised cushion.\n\n' +
      'The mat cover comes off for the washing machine.',
    options: optionsOf(gymOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-SP-GYM',
      options: gymOptions,
      price: 299,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: 'From birth' },
      { label: 'Mat size', value: '100 × 80 cm' },
      { label: 'Hanging toys', value: '4, removable' },
      { label: 'Care', value: 'Mat cover machine washable' },
    ],
    sort_rank: 1516,
    collections: ['new-arrivals'],
    image_count: 4,
    released: '2026-09-11',
  },
  {
    handle: 'oasis-kids-changing-backpack',
    title: 'Oasis Kids Changing Backpack',
    brand: 'Oasis Kids',
    category: 'baby-care',
    description:
      'A wipe-clean backpack with a fold-out changing mat, insulated bottle pockets and a wide top opening that shows everything at a glance.\n\n' +
      'Pram straps clip it to the handlebar, and a zipped back pocket keeps phone and keys away from the nappies.',
    options: optionsOf(changingBagOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-OK-BAG',
      options: changingBagOptions,
      price: 249,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Capacity', value: '22 litres' },
      { label: 'Material', value: 'Water-resistant recycled polyester' },
      { label: 'Includes', value: 'Changing mat, pram straps' },
      { label: 'Pockets', value: '12, including 2 insulated' },
    ],
    sort_rank: 1517,
    image_count: 3,
    released: '2026-09-27',
  },
  {
    handle: 'little-falcon-teether-trio',
    title: 'Little Falcon Teether Trio',
    brand: 'Little Falcon',
    category: 'baby-care',
    description:
      'Three textured teethers shaped like a date palm, a crescent and a little falcon, each easy for small hands to hold.\n\n' +
      'They can be chilled in the fridge for extra relief and rinse clean under the tap.',
    options: optionsOf(teetherOptions),
    variants: matrixVariants({
      skuPrefix: 'KT-LF-TTH',
      options: teetherOptions,
      price: (v) => (v.Pack === '6 pack' ? 69 : 39),
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Age range', value: '3 months and up' },
      { label: 'Material', value: 'Food-grade silicone' },
      { label: 'Care', value: 'Rinse or sterilise; fridge safe' },
    ],
    sort_rank: 1518,
    image_count: 2,
    released: '2026-10-13',
  },
];
