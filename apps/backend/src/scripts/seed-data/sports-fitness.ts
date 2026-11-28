import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * sports-fitness (rank 6) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['sports-fitness'] in rules.ts: 18-20 products including fixtures; 2 sale, 1 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with SF-. Validate with checkCategory('sports-fitness', products).
 *
 * 18 authored products + the marina-yoga-mat fixture = 19: fitness 10, outdoor 9. 55 variants, 5 with stock 0.
 */

/** Stock per variant in matrix order. */
const stockList =
  (...values: number[]) =>
  (_values: Record<string, string>, index: number): number =>
    values[index] ?? 0;

const option = (title: string, values: string[]) => ({ title, values });

// ---------------------------------------------------------------------------------------------------------------
// fitness
// ---------------------------------------------------------------------------------------------------------------

const DUMBBELL_PRICES: Record<string, number> = {
  '2 kg': 89,
  '4 kg': 149,
  '6 kg': 199,
  '8 kg': 259,
  '10 kg': 319,
};
const DUMBBELL_WEIGHTS = Object.keys(DUMBBELL_PRICES);

const hexDumbbells: SeedProduct = {
  handle: 'marina-active-hex-dumbbell-pair',
  title: 'Marina Active Hex Dumbbell Pair',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'Six-sided heads keep these dumbbells from rolling across the floor between sets, and the rubber coating ' +
    'stays quiet on tiles and parquet.\n\n' +
    'The chrome handles have a fine knurl that holds on through sweaty palms. Sold as a matched pair, so a ' +
    'living-room corner turns into a proper strength station.',
  options: [option('Weight', DUMBBELL_WEIGHTS)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-HEXDB',
    options: [{ title: 'Weight', values: DUMBBELL_WEIGHTS }],
    price: (v) => DUMBBELL_PRICES[v.Weight ?? ''] ?? 0,
    stock: stockList(40, 32, 24, 14, 0),
  }),
  specs: [
    { label: 'Sold as', value: 'Pair' },
    { label: 'Head', value: 'Rubber-coated cast iron' },
    { label: 'Handle', value: 'Knurled chrome, 32 mm' },
    { label: 'Shape', value: 'Hexagonal, anti-roll' },
  ],
  sort_rank: 1601,
  image_count: 3,
  released: '2026-01-15',
};

const RESISTANCE_PACKS = ['Set of 3', 'Set of 5'];

const resistanceBands: SeedProduct = {
  handle: 'marina-active-loop-resistance-bands',
  title: 'Marina Active Loop Resistance Bands',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'Fabric loop bands in graded tensions for glute bridges, lateral walks and warm-ups before a run.\n\n' +
    'The woven sleeve will not roll up your thighs or pinch skin, and the set packs into a small drawstring ' +
    'pouch for the gym bag or a hotel room.',
  options: [option('Pack', RESISTANCE_PACKS)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-LOOP',
    options: [{ title: 'Pack', values: RESISTANCE_PACKS, codes: ['3', '5'] }],
    price: (v) => (v.Pack === 'Set of 5' ? 89 : 59),
    stock: stockList(120, 85),
  }),
  specs: [
    { label: 'Material', value: 'Woven cotton blend with latex grip' },
    { label: 'Width', value: '8 cm' },
    { label: 'Tensions', value: 'Light to extra heavy' },
    { label: 'Includes', value: 'Drawstring pouch' },
  ],
  sort_rank: 1602,
  image_count: 2,
  released: '2026-01-31',
};

const BLOCK_PACKS = ['Single', 'Pair'];

const corkBlock: SeedProduct = {
  handle: 'marina-active-cork-yoga-block',
  title: 'Marina Active Cork Yoga Block',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'A dense cork block that gives you a little extra height in standing poses and a firm seat in long holds.\n\n' +
    'Cork is naturally grippy and gets better as it wears in. The rounded edges are kind to wrists and knees ' +
    'when you lean on it.',
  options: [option('Pack', BLOCK_PACKS)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-CORK',
    options: [{ title: 'Pack', values: BLOCK_PACKS, codes: ['1', '2'] }],
    price: (v) => (v.Pack === 'Pair' ? 89 : 49),
    stock: stockList(66, 38),
  }),
  specs: [
    { label: 'Material', value: 'Natural cork' },
    { label: 'Size', value: '23 × 15 × 7.5 cm' },
    { label: 'Weight', value: '650 g per block' },
  ],
  sort_rank: 1603,
  image_count: 2,
  released: '2026-02-16',
};

const LEGGING_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const LEGGING_COLOURS = ['Black', 'Sea Blue'];

const studioLeggings: SeedProduct = {
  handle: 'marina-active-studio-leggings',
  title: 'Marina Active High-Rise Studio Leggings',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'Soft, opaque leggings with a high waistband that stays in place through deep squats and inversions.\n\n' +
    'The brushed fabric wicks sweat and dries quickly, so they work for a morning class and the walk home in ' +
    'the heat. A hidden pocket in the waistband holds a key card.\n\n' +
    'Flatlock seams sit flat against the skin and will not rub on longer sessions.',
  options: [option('Size', LEGGING_SIZES), option('Colour', LEGGING_COLOURS)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-LEG',
    options: [
      { title: 'Size', values: LEGGING_SIZES },
      { title: 'Colour', values: LEGGING_COLOURS, codes: ['BLK', 'SEA'] },
    ],
    price: 149,
    stock: stockList(12, 0, 26, 18, 34, 22, 28, 16, 14, 9),
  }),
  specs: [
    { label: 'Fabric', value: '78% recycled polyamide, 22% elastane' },
    { label: 'Rise', value: 'High rise' },
    { label: 'Inseam', value: '68 cm (size M)' },
    { label: 'Pocket', value: 'Waistband key pocket' },
    { label: 'Care', value: 'Machine wash cold' },
  ],
  sort_rank: 1604,
  image_count: 4,
  released: '2026-03-04',
};

const KETTLEBELL_PRICES: Record<string, number> = { '8 kg': 229, '12 kg': 299, '16 kg': 369 };
const KETTLEBELL_WEIGHTS = Object.keys(KETTLEBELL_PRICES);

const kettlebell: SeedProduct = {
  handle: 'marina-active-powder-coat-kettlebell',
  title: 'Marina Active Powder-Coat Kettlebell',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'A single-cast iron kettlebell with a wide, flat base that sits steady for renegade rows.\n\n' +
    'The textured powder coat takes chalk well and gives a dry grip for swings, cleans and goblet squats. ' +
    'Each weight has a colour band on the handle so you can grab the right one mid-circuit.',
  options: [option('Weight', KETTLEBELL_WEIGHTS)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-KB',
    options: [{ title: 'Weight', values: KETTLEBELL_WEIGHTS }],
    price: (v) => KETTLEBELL_PRICES[v.Weight ?? ''] ?? 0,
    stock: stockList(30, 21, 11),
  }),
  specs: [
    { label: 'Material', value: 'Single-cast iron' },
    { label: 'Finish', value: 'Textured powder coat' },
    { label: 'Handle diameter', value: '35 mm' },
    { label: 'Base', value: 'Flat, non-wobble' },
  ],
  sort_rank: 1605,
  image_count: 3,
  released: '2026-03-20',
};

const jumpRope: SeedProduct = {
  handle: 'marina-active-speed-jump-rope',
  title: 'Marina Active Speed Jump Rope',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'A coated steel cable on ball-bearing handles that spins fast enough for double-unders.\n\n' +
    'Adjust the length in a minute with the screw-lock collar, then coil it into the zip pouch. Ten minutes ' +
    'on the balcony counts as a workout.',
  options: [],
  variants: matrixVariants({ skuPrefix: 'SF-MA-ROPE', options: [], price: 39, stock: 140 }),
  specs: [
    { label: 'Cable', value: 'PVC-coated steel, 2.5 mm' },
    { label: 'Length', value: 'Up to 3 m, adjustable' },
    { label: 'Handles', value: 'Aluminium with ball bearings' },
  ],
  sort_rank: 1606,
  image_count: 2,
  released: '2026-04-05',
};

const ROLLER_PRICES: Record<string, number> = { '33 cm': 69, '45 cm': 89, '90 cm': 129 };
const ROLLER_SIZES = Object.keys(ROLLER_PRICES);

const foamRoller: SeedProduct = {
  handle: 'marina-active-grid-foam-roller',
  title: 'Marina Active Grid Foam Roller',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'A firm roller with a raised grid surface that works into tight calves, quads and upper back after training.\n\n' +
    'The hollow core keeps it light and holds its shape under full body weight. The long size doubles as a ' +
    'balance tool for core work along the spine.',
  options: [option('Size', ROLLER_SIZES)],
  variants: matrixVariants({
    skuPrefix: 'SF-MA-ROLL',
    options: [{ title: 'Size', values: ROLLER_SIZES }],
    price: (v) => ROLLER_PRICES[v.Size ?? ''] ?? 0,
    stock: stockList(48, 36, 15),
  }),
  specs: [
    { label: 'Diameter', value: '14 cm' },
    { label: 'Core', value: 'Hollow, rigid' },
    { label: 'Surface', value: 'Raised grid foam' },
    { label: 'Max load', value: '150 kg' },
  ],
  sort_rank: 1607,
  image_count: 3,
  released: '2026-04-21',
};

const workoutBench: SeedProduct = {
  handle: 'marina-active-folding-incline-bench',
  title: 'Marina Active Folding Incline Bench',
  brand: 'Marina Active',
  category: 'fitness',
  description:
    'A sturdy bench with seven back positions, from a slight decline to fully upright, for presses, rows and ' +
    'step-ups.\n\n' +
    'It folds flat to slide under a bed or behind a door, and the front wheels make it easy to move on your own. ' +
    'The padding is thick enough for long sessions without feeling soft.',
  options: [],
  variants: matrixVariants({ skuPrefix: 'SF-MA-BENCH', options: [], price: 699, stock: 18 }),
  specs: [
    { label: 'Back positions', value: '7, from -10° to 90°' },
    { label: 'Max load', value: '250 kg' },
    { label: 'Folded size', value: '125 × 30 × 25 cm' },
    { label: 'Frame', value: 'Powder-coated steel' },
    { label: 'Weight', value: '17 kg' },
  ],
  sort_rank: 1608,
  image_count: 3,
  released: '2026-05-07',
};

const pullUpBar: SeedProduct = {
  handle: 'jebel-gear-doorway-pull-up-bar',
  title: 'Jebel Gear Doorway Pull-Up Bar',
  brand: 'Jebel Gear',
  category: 'fitness',
  description:
    'A leverage-mounted bar that hooks over a standard door frame with no screws, so it suits rented flats.\n\n' +
    'Wide, neutral and narrow grips cover pull-ups, chin-ups and hanging knee raises. Lift it off and it ' +
    'works on the floor for push-ups and dips.',
  options: [],
  variants: matrixVariants({ skuPrefix: 'SF-JG-PULL', options: [], price: 129, stock: 44 }),
  specs: [
    { label: 'Door width', value: '61-81 cm' },
    { label: 'Max load', value: '120 kg' },
    { label: 'Grips', value: 'Wide, neutral, narrow' },
    { label: 'Mounting', value: 'Leverage, no screws' },
  ],
  sort_rank: 1609,
  image_count: 2,
  released: '2026-05-23',
};

// ---------------------------------------------------------------------------------------------------------------
// outdoor
// ---------------------------------------------------------------------------------------------------------------

const TENT_PRICES: Record<string, number> = { '2-person': 449, '3-person': 549, '4-person': 649 };
const TENT_SIZES = Object.keys(TENT_PRICES);

const domeTent: SeedProduct = {
  handle: 'jebel-gear-ridgeline-dome-tent',
  title: 'Jebel Gear Ridgeline Dome Tent',
  brand: 'Jebel Gear',
  category: 'outdoor',
  description:
    'A free-standing dome tent with two doors and mesh walls that let the evening breeze through on a ' +
    'mountain campsite.\n\n' +
    'Colour-coded poles and clips mean one person can pitch it before the light goes. The reflective flysheet ' +
    'keeps the inside cooler at sunrise and sheds the odd winter shower.\n\n' +
    'Everything packs into a compression bag with a separate pocket for pegs.',
  options: [option('Size', TENT_SIZES)],
  variants: matrixVariants({
    skuPrefix: 'SF-JG-DOME',
    options: [{ title: 'Size', values: TENT_SIZES, codes: ['2P', '3P', '4P'] }],
    price: (v) => TENT_PRICES[v.Size ?? ''] ?? 0,
    stock: stockList(16, 11, 0),
  }),
  specs: [
    { label: 'Doors', value: '2, with vestibules' },
    { label: 'Flysheet', value: 'Reflective ripstop polyester' },
    { label: 'Poles', value: 'Aluminium, colour-coded' },
    { label: 'Packed size', value: '50 × 18 cm (3-person)' },
    { label: 'Water rating', value: '3,000 mm' },
  ],
  sort_rank: 1610,
  collections: ['new-arrivals'],
  image_count: 4,
  released: '2026-11-07',
};

const DAYPACK_VOLUMES = ['20 L', '30 L'];
const DAYPACK_COLOURS = ['Olive', 'Slate'];

const trailDaypack: SeedProduct = {
  handle: 'jebel-gear-wadi-trail-daypack',
  title: 'Jebel Gear Wadi Trail Daypack',
  brand: 'Jebel Gear',
  category: 'outdoor',
  description:
    'A light daypack with a ventilated back panel that keeps air moving on a hot wadi hike.\n\n' +
    'There is a sleeve for a hydration bladder, side pockets that fit a big water bottle and a padded hip belt ' +
    'that takes the weight off your shoulders. A rain cover tucks into the base.',
  options: [option('Volume', DAYPACK_VOLUMES), option('Colour', DAYPACK_COLOURS)],
  variants: matrixVariants({
    skuPrefix: 'SF-JG-WADI',
    options: [
      { title: 'Volume', values: DAYPACK_VOLUMES },
      { title: 'Colour', values: DAYPACK_COLOURS },
    ],
    price: (v) => (v.Volume === '30 L' ? 249 : 199),
    stock: stockList(27, 19, 21, 12),
  }),
  specs: [
    { label: 'Back panel', value: 'Ventilated mesh' },
    { label: 'Hydration', value: 'Bladder sleeve up to 3 L' },
    { label: 'Rain cover', value: 'Included' },
    { label: 'Weight', value: '780 g (20 L)' },
  ],
  sort_rank: 1611,
  image_count: 3,
  released: '2026-06-08',
};

const FLASK_PRICES: Record<string, number> = { '500 ml': 79, '750 ml': 99, '1 L': 119 };
const FLASK_VOLUMES = Object.keys(FLASK_PRICES);
const FLASK_COLOURS = ['Sand', 'Black'];

const insulatedFlask: SeedProduct = {
  handle: 'jebel-gear-summit-insulated-flask',
  title: 'Jebel Gear Summit Insulated Flask',
  brand: 'Jebel Gear',
  category: 'outdoor',
  description:
    'Double-wall steel keeps water icy for a full day in the car or on the trail, and karak hot for the drive ' +
    'back.\n\n' +
    'The wide mouth takes ice cubes, and the leak-proof cap has a loop that clips to a pack strap.',
  options: [option('Volume', FLASK_VOLUMES), option('Colour', FLASK_COLOURS)],
  variants: matrixVariants({
    skuPrefix: 'SF-JG-FLASK',
    options: [
      { title: 'Volume', values: FLASK_VOLUMES, codes: ['500', '750', '1000'] },
      { title: 'Colour', values: FLASK_COLOURS },
    ],
    price: (v) => FLASK_PRICES[v.Volume ?? ''] ?? 0,
    stock: stockList(64, 58, 45, 39, 23, 0),
  }),
  specs: [
    { label: 'Body', value: 'Double-wall stainless steel' },
    { label: 'Cold', value: 'Up to 24 hours' },
    { label: 'Hot', value: 'Up to 12 hours' },
    { label: 'Cap', value: 'Leak-proof with carry loop' },
  ],
  sort_rank: 1612,
  image_count: 3,
  released: '2026-07-10',
};

const POLE_PACKS = ['Single', 'Pair'];

const trekkingPoles: SeedProduct = {
  handle: 'jebel-gear-carbon-trekking-poles',
  title: 'Jebel Gear Carbon Trekking Poles',
  brand: 'Jebel Gear',
  category: 'outdoor',
  description:
    'Three-section carbon poles that take the strain off your knees on steep, loose descents.\n\n' +
    'Flick locks set the length in seconds, and the foam grips stay comfortable in warm hands. Swap the ' +
    'tungsten tips for the rubber feet when the trail turns to rock slab.',
  options: [option('Pack', POLE_PACKS)],
  variants: matrixVariants({
    skuPrefix: 'SF-JG-POLE',
    options: [{ title: 'Pack', values: POLE_PACKS, codes: ['1', '2'] }],
    price: (v) => (v.Pack === 'Pair' ? 199 : 119),
    stock: stockList(24, 31),
  }),
  specs: [
    { label: 'Shaft', value: 'Carbon fibre, 3 sections' },
    { label: 'Length', value: '105-135 cm' },
    { label: 'Locks', value: 'Flick lock' },
    { label: 'Tips', value: 'Tungsten, with rubber feet' },
  ],
  sort_rank: 1613,
  sale_percent: 15,
  image_count: 2,
  released: '2026-07-26',
};

const headlamp: SeedProduct = {
  handle: 'jebel-gear-rechargeable-headlamp',
  title: 'Jebel Gear Rechargeable Headlamp',
  brand: 'Jebel Gear',
  category: 'outdoor',
  description:
    'A compact headlamp with a bright flood beam for setting up camp and a long spot beam for the walk out ' +
    'after sunset.\n\n' +
    'A red light mode keeps your night vision and does not dazzle the rest of the group. It charges over USB-C ' +
    'and shows the battery level when you switch it on.',
  options: [],
  variants: matrixVariants({ skuPrefix: 'SF-JG-LAMP', options: [], price: 89, stock: 72 }),
  specs: [
    { label: 'Output', value: 'Up to 400 lumens' },
    { label: 'Modes', value: 'Flood, spot, red' },
    { label: 'Charging', value: 'USB-C' },
    { label: 'Run time', value: 'Up to 40 hours on low' },
  ],
  sort_rank: 1614,
  image_count: 2,
  released: '2026-08-11',
};

const SUP_SIZES = ['10\'6"', '11\'6"'];

const paddleBoard: SeedProduct = {
  handle: 'kite-beach-inflatable-paddle-board',
  title: 'Kite Beach Inflatable Paddle Board',
  brand: 'Kite Beach',
  category: 'outdoor',
  description:
    'A stable, wide inflatable board for calm mornings on the water, whether you are new to paddling or ' +
    'taking a long glide along the shore.\n\n' +
    'Drop-stitch layers pump up stiff enough to stand on with confidence, and the textured deck pad stays ' +
    'grippy when wet. The kit includes a three-piece paddle, a dual-action pump, a leash and a wheeled ' +
    'backpack.\n\n' +
    'Deflated, it fits in a car boot with room to spare.',
  options: [option('Size', SUP_SIZES)],
  variants: matrixVariants({
    skuPrefix: 'SF-KB-SUP',
    options: [{ title: 'Size', values: SUP_SIZES, codes: ['106', '116'] }],
    price: (v) => (v.Size === '11\'6"' ? 1799 : 1599),
    stock: stockList(9, 6),
  }),
  specs: [
    { label: 'Width', value: '84 cm' },
    { label: 'Thickness', value: '15 cm' },
    { label: 'Max rider weight', value: '130 kg (11\'6")' },
    { label: 'Construction', value: 'Double-layer drop-stitch' },
    { label: 'Includes', value: 'Paddle, pump, leash, backpack' },
  ],
  sort_rank: 1615,
  collections: ['featured'],
  image_count: 4,
  released: '2026-08-27',
};

const TOWEL_COLOURS = ['Coral', 'Lagoon', 'Sand'];

const beachTowel: SeedProduct = {
  handle: 'kite-beach-quick-dry-towel',
  title: 'Kite Beach Quick-Dry Towel',
  brand: 'Kite Beach',
  category: 'outdoor',
  description:
    'A large microfibre towel that sand shakes straight off, so less of the beach comes home with you.\n\n' +
    'It dries in the sun in a fraction of the time of cotton and folds into a pouch the size of a paperback.',
  options: [option('Colour', TOWEL_COLOURS)],
  variants: matrixVariants({
    skuPrefix: 'SF-KB-TOWEL',
    options: [{ title: 'Colour', values: TOWEL_COLOURS, codes: ['COR', 'LAG', 'SND'] }],
    price: 69,
    stock: stockList(0, 46, 52),
  }),
  specs: [
    { label: 'Size', value: '180 × 90 cm' },
    { label: 'Material', value: 'Microfibre' },
    { label: 'Weight', value: '320 g' },
  ],
  sort_rank: 1616,
  image_count: 3,
  released: '2026-09-12',
};

const SNORKEL_SIZES = ['S/M', 'L/XL'];

const snorkelSet: SeedProduct = {
  handle: 'kite-beach-snorkel-mask-set',
  title: 'Kite Beach Snorkel Mask Set',
  brand: 'Kite Beach',
  category: 'outdoor',
  description:
    'A tempered-glass mask with a soft silicone skirt and a dry-top snorkel that closes when a wave rolls over.\n\n' +
    'Short adjustable fins round out the set for exploring the reef off a calm beach. Everything fits in the ' +
    'mesh bag, which drains on the walk back to the car.',
  options: [option('Size', SNORKEL_SIZES)],
  variants: matrixVariants({
    skuPrefix: 'SF-KB-SNORK',
    options: [{ title: 'Size', values: SNORKEL_SIZES, codes: ['SM', 'LXL'] }],
    price: 149,
    stock: stockList(37, 29),
  }),
  specs: [
    { label: 'Lens', value: 'Tempered glass' },
    { label: 'Skirt', value: 'Silicone' },
    { label: 'Snorkel', value: 'Dry-top valve' },
    { label: 'Includes', value: 'Mask, snorkel, fins, mesh bag' },
  ],
  sort_rank: 1617,
  sale_percent: 20,
  image_count: 3,
  released: '2026-09-28',
};

const beachShade: SeedProduct = {
  handle: 'kite-beach-pop-up-sun-shelter',
  title: 'Kite Beach Pop-Up Sun Shelter',
  brand: 'Kite Beach',
  category: 'outdoor',
  description:
    'A shelter that springs open in seconds and gives a family a patch of real shade on a bright afternoon.\n\n' +
    'Sand pockets on each side hold it down in a sea breeze, and the mesh windows let air through so it does ' +
    'not turn into an oven. It twists back into a flat disc for the walk home.',
  options: [],
  variants: matrixVariants({ skuPrefix: 'SF-KB-SHADE', options: [], price: 259, stock: 33 }),
  specs: [
    { label: 'Fits', value: '3-4 people' },
    { label: 'Sun protection', value: 'UPF 50+' },
    { label: 'Open size', value: '220 × 140 × 120 cm' },
    { label: 'Packed', value: '80 cm flat disc' },
  ],
  sort_rank: 1618,
  image_count: 2,
  released: '2026-10-14',
};

export const products: readonly SeedProduct[] = [
  hexDumbbells,
  resistanceBands,
  corkBlock,
  studioLeggings,
  kettlebell,
  jumpRope,
  foamRoller,
  workoutBench,
  pullUpBar,
  domeTent,
  trailDaypack,
  insulatedFlask,
  trekkingPoles,
  headlamp,
  paddleBoard,
  beachTowel,
  snorkelSet,
  beachShade,
];
