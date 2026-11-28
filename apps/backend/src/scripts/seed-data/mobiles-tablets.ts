import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * mobiles-tablets (rank 0) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['mobiles-tablets'] in rules.ts: exactly 28 products including fixtures; 3 sale, 2 featured, 2 new-arrivals, 0 fully out of stock;
 * SKUs start with MT-. Validate with checkCategory('mobiles-tablets', products).
 *
 * Leaf counts with the fixture aurora-x5-smartphone: smartphones 11, tablets 7, mobile-accessories 10.
 * Every name, model and line of copy is invented.
 */

/** Price per Storage value, for matrix variants priced by storage tier. */
const byStorage =
  (prices: Record<string, number>) =>
  (values: Record<string, string>): number => {
    const price = values.Storage === undefined ? undefined : prices[values.Storage];
    if (price === undefined) {
      throw new Error(`mobiles-tablets: no price for storage ${values.Storage ?? '(none)'}`);
    }
    return price;
  };

/** Stock that is 0 for the variant at `soldOutIndex` and `inStock` otherwise. */
const soldOutAt =
  (soldOutIndex: number, inStock: number) =>
  (_values: Record<string, string>, index: number): number =>
    index === soldOutIndex ? 0 : inStock;

export const products: readonly SeedProduct[] = [
  // ----------------------------------------------------------------------------------------------- smartphones
  {
    handle: 'aurora-x5-lite',
    title: 'Aurora X5 Lite',
    brand: 'Aurora',
    category: 'smartphones',
    description:
      'The lighter sibling of the X5 keeps the bright display and drops a little weight, so it slips easily into a kandura pocket.\n\n' +
      'A single 50 MP camera covers everyday shots, and the battery is tuned to last from the school run to late dinner.',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Midnight', 'Sand'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-X5L',
      options: [
        { title: 'Storage', values: ['128 GB', '256 GB'], codes: ['128', '256'] },
        { title: 'Colour', values: ['Midnight', 'Sand'], codes: ['MID', 'SND'] },
      ],
      price: byStorage({ '128 GB': 1299, '256 GB': 1499 }),
      stock: soldOutAt(3, 24),
    }),
    specs: [
      { label: 'Display', value: '6.4-inch OLED, 90 Hz' },
      { label: 'Camera', value: '50 MP main' },
      { label: 'Battery', value: '4,500 mAh' },
      { label: 'Weight', value: '172 g' },
    ],
    sort_rank: 1001,
    image_count: 3,
    released: '2026-01-09',
  },
  {
    handle: 'aurora-arc-fold',
    title: 'Aurora Arc Fold',
    brand: 'Aurora',
    category: 'smartphones',
    description:
      'A phone that opens into a small tablet, with a hinge that holds firm at any angle for hands-free video calls.\n\n' +
      'The outer screen handles quick replies, while the inner panel gives maps and spreadsheets room to breathe.\n\n' +
      'Folded, it is barely thicker than a standard phone and fits a jacket pocket.',
    options: [
      { title: 'Storage', values: ['256 GB', '512 GB'] },
      { title: 'Colour', values: ['Charcoal', 'Pearl'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-ARC',
      options: [
        { title: 'Storage', values: ['256 GB', '512 GB'], codes: ['256', '512'] },
        { title: 'Colour', values: ['Charcoal', 'Pearl'], codes: ['CHR', 'PRL'] },
      ],
      price: byStorage({ '256 GB': 4499, '512 GB': 4999 }),
      stock: 8,
    }),
    specs: [
      { label: 'Inner display', value: '7.6-inch foldable OLED, 120 Hz' },
      { label: 'Outer display', value: '6.2-inch OLED' },
      { label: 'Camera', value: '50 MP main, 12 MP ultra-wide, 10 MP telephoto' },
      { label: 'Battery', value: '4,400 mAh' },
      { label: 'Hinge', value: 'Free-stop, rated for 400,000 folds' },
    ],
    sort_rank: 1002,
    collections: ['featured'],
    image_count: 4,
    released: '2026-10-24',
  },
  {
    handle: 'nimbus-n8',
    title: 'Nimbus N8',
    brand: 'Nimbus Mobile',
    category: 'smartphones',
    description:
      'A dependable everyday phone with a large screen, stereo speakers and a fingerprint reader in the power key.\n\n' +
      'Two days of light use per charge makes it an easy pick for a first smartphone or a reliable spare.',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Black', 'Sea Blue', 'Mint'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-NIM-N8',
      options: [
        { title: 'Storage', values: ['128 GB', '256 GB'], codes: ['128', '256'] },
        { title: 'Colour', values: ['Black', 'Sea Blue', 'Mint'], codes: ['BLK', 'SEA', 'MNT'] },
      ],
      price: byStorage({ '128 GB': 999, '256 GB': 1199 }),
      stock: soldOutAt(5, 30),
    }),
    specs: [
      { label: 'Display', value: '6.7-inch LCD, 90 Hz' },
      { label: 'Camera', value: '48 MP main, 8 MP ultra-wide' },
      { label: 'Battery', value: '5,000 mAh' },
      { label: 'Dual SIM', value: 'Yes (two nano)' },
    ],
    sort_rank: 1003,
    image_count: 3,
    released: '2026-02-02',
  },
  {
    handle: 'nimbus-n8-max',
    title: 'Nimbus N8 Max',
    brand: 'Nimbus Mobile',
    category: 'smartphones',
    description:
      'The N8 Max stretches the screen, the battery and the zoom, for people who watch more than they scroll.\n\n' +
      'A periscope lens brings far-off details closer, and 67 W charging tops it up during a coffee stop.',
    options: [
      { title: 'Storage', values: ['256 GB', '512 GB'] },
      { title: 'Colour', values: ['Black', 'Glacier'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-NIM-N8M',
      options: [
        { title: 'Storage', values: ['256 GB', '512 GB'], codes: ['256', '512'] },
        { title: 'Colour', values: ['Black', 'Glacier'], codes: ['BLK', 'GLC'] },
      ],
      price: byStorage({ '256 GB': 1999, '512 GB': 2299 }),
      stock: 15,
    }),
    specs: [
      { label: 'Display', value: '6.9-inch OLED, 120 Hz' },
      { label: 'Camera', value: '64 MP main, 3x periscope zoom' },
      { label: 'Battery', value: '5,500 mAh' },
      { label: 'Charging', value: '67 W wired' },
    ],
    sort_rank: 1004,
    sale_percent: 15,
    image_count: 4,
    released: '2026-03-14',
  },
  {
    handle: 'nimbus-go-4g',
    title: 'Nimbus Go 4G',
    brand: 'Nimbus Mobile',
    category: 'smartphones',
    description:
      'A compact, no-fuss phone for calls, messages and the apps that matter, at a price that leaves room in the budget.\n\n' +
      'Its plastic back shrugs off scuffs, and the headphone jack is still where you expect it.',
    options: [],
    variants: [{ options: {}, sku: 'MT-NIM-GO4G', price: 549, stock: 60 }],
    specs: [
      { label: 'Display', value: '6.1-inch LCD' },
      { label: 'Camera', value: '13 MP main' },
      { label: 'Battery', value: '4,000 mAh' },
    ],
    sort_rank: 1005,
    image_count: 2,
    released: '2026-01-17',
  },
  {
    handle: 'falconet-hawk-pro',
    title: 'Falconet Hawk Pro',
    brand: 'Falconet',
    category: 'smartphones',
    description:
      'Falconet built the Hawk Pro around its camera: a large sensor that keeps desert sunsets rich and night markets sharp.\n\n' +
      'A titanium-toned frame and matte glass back keep fingerprints away, and the screen stays smooth at 120 Hz.\n\n' +
      'Seven years of security updates are promised from launch.',
    options: [
      { title: 'Storage', values: ['256 GB', '512 GB', '1 TB'] },
      { title: 'Colour', values: ['Graphite', 'Dune Gold'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-HKP',
      options: [
        { title: 'Storage', values: ['256 GB', '512 GB', '1 TB'], codes: ['256', '512', '1TB'] },
        { title: 'Colour', values: ['Graphite', 'Dune Gold'], codes: ['GRP', 'DGD'] },
      ],
      price: byStorage({ '256 GB': 3299, '512 GB': 3699, '1 TB': 4299 }),
      stock: soldOutAt(5, 12),
    }),
    specs: [
      { label: 'Display', value: '6.7-inch LTPO OLED, 1-120 Hz' },
      { label: 'Camera', value: '50 MP 1-inch main, 50 MP ultra-wide, 5x telephoto' },
      { label: 'Battery', value: '5,100 mAh' },
      { label: 'Water resistance', value: 'IP68' },
      { label: 'Updates', value: '7 years of security updates' },
    ],
    sort_rank: 1006,
    image_count: 4,
    released: '2026-09-14',
  },
  {
    handle: 'falconet-sprint',
    title: 'Falconet Sprint',
    brand: 'Falconet',
    category: 'smartphones',
    description:
      'A quick, light phone for students and commuters, with a smooth screen and a battery that keeps up with long days.\n\n' +
      'It comes in three bright finishes, each with a matching soft case in the box.',
    options: [{ title: 'Colour', values: ['Coral', 'Sky', 'Black'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-SPR',
      options: [{ title: 'Colour', values: ['Coral', 'Sky', 'Black'], codes: ['CRL', 'SKY', 'BLK'] }],
      price: 799,
      stock: 35,
    }),
    specs: [
      { label: 'Display', value: '6.6-inch LCD, 120 Hz' },
      { label: 'Storage', value: '128 GB, microSD up to 1 TB' },
      { label: 'Battery', value: '5,000 mAh' },
      { label: 'In the box', value: 'Soft case, USB-C cable' },
    ],
    sort_rank: 1007,
    collections: ['new-arrivals'],
    image_count: 3,
    released: '2026-11-09',
  },
  {
    handle: 'falconet-rugged-r2',
    title: 'Falconet Rugged R2',
    brand: 'Falconet',
    category: 'smartphones',
    description:
      'A tough phone for site visits, dune drives and fishing trips, sealed against dust and sand and built to survive drops.\n\n' +
      'The screen works with wet fingers and work gloves, and a programmable side key opens the torch in one press.',
    options: [{ title: 'Colour', values: ['Olive', 'Black'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-R2',
      options: [{ title: 'Colour', values: ['Olive', 'Black'], codes: ['OLV', 'BLK'] }],
      price: 1599,
      stock: 18,
    }),
    specs: [
      { label: 'Display', value: '6.3-inch LCD, glove mode' },
      { label: 'Protection', value: 'IP69, 1.5 m drop tested' },
      { label: 'Battery', value: '8,000 mAh' },
      { label: 'Storage', value: '256 GB' },
    ],
    sort_rank: 1008,
    image_count: 3,
    released: '2026-05-09',
  },
  {
    handle: 'sanad-one',
    title: 'Sanad One',
    brand: 'Sanad',
    category: 'smartphones',
    description:
      'Sanad One covers the essentials well: a clear screen, a steady camera and a battery that lasts through a busy weekend.\n\n' +
      'Arabic and English are set up out of the box, and the large default font helps at a glance.',
    options: [{ title: 'Storage', values: ['64 GB', '128 GB'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-SAN-ONE',
      options: [{ title: 'Storage', values: ['64 GB', '128 GB'], codes: ['64', '128'] }],
      price: byStorage({ '64 GB': 599, '128 GB': 699 }),
      stock: 40,
    }),
    specs: [
      { label: 'Display', value: '6.5-inch LCD' },
      { label: 'Camera', value: '50 MP main' },
      { label: 'Battery', value: '5,000 mAh' },
    ],
    sort_rank: 1009,
    image_count: 2,
    released: '2026-04-07',
  },
  {
    handle: 'sanad-easy-talk',
    title: 'Sanad Easy Talk',
    brand: 'Sanad',
    category: 'smartphones',
    description:
      'A simplified smartphone with big icons, loud and clear calls and an SOS key on the back that alerts chosen family members.\n\n' +
      'The charging cradle makes topping up easy, and setup can be done remotely by a relative.',
    options: [],
    variants: [{ options: {}, sku: 'MT-SAN-EASY', price: 499, stock: 25 }],
    specs: [
      { label: 'Display', value: '5.5-inch LCD, large-icon mode' },
      { label: 'Safety', value: 'SOS key with location sharing' },
      { label: 'Battery', value: '3,500 mAh' },
      { label: 'In the box', value: 'Charging cradle' },
    ],
    sort_rank: 1010,
    image_count: 2,
    released: '2026-02-18',
  },

  // --------------------------------------------------------------------------------------------------- tablets
  {
    handle: 'aurora-slate-11',
    title: 'Aurora Slate 11',
    brand: 'Aurora',
    category: 'tablets',
    description:
      'An 11-inch tablet with a sharp, anti-glare screen for reading, sketching and streaming on the sofa.\n\n' +
      'Four speakers fill a room, and the battery carries a full long-haul flight of films.',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Midnight', 'Sand'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-SL11',
      options: [
        { title: 'Storage', values: ['128 GB', '256 GB'], codes: ['128', '256'] },
        { title: 'Colour', values: ['Midnight', 'Sand'], codes: ['MID', 'SND'] },
      ],
      price: byStorage({ '128 GB': 1899, '256 GB': 2199 }),
      stock: soldOutAt(2, 14),
    }),
    specs: [
      { label: 'Display', value: '11-inch LCD, 2560 x 1600, anti-glare' },
      { label: 'Speakers', value: 'Quad stereo' },
      { label: 'Battery', value: '8,600 mAh, up to 13 h video' },
      { label: 'Stylus support', value: 'Yes' },
    ],
    sort_rank: 1011,
    image_count: 3,
    released: '2026-07-04',
  },
  {
    handle: 'aurora-slate-mini',
    title: 'Aurora Slate Mini',
    brand: 'Aurora',
    category: 'tablets',
    description:
      'An 8.7-inch tablet that holds comfortably in one hand, made for e-books, recipes and video calls.\n\n' +
      'It weighs about the same as a paperback and charges with the same cable as your phone.',
    options: [{ title: 'Storage', values: ['64 GB', '128 GB'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-SLM',
      options: [{ title: 'Storage', values: ['64 GB', '128 GB'], codes: ['64', '128'] }],
      price: byStorage({ '64 GB': 1199, '128 GB': 1399 }),
      stock: 20,
    }),
    specs: [
      { label: 'Display', value: '8.7-inch LCD' },
      { label: 'Weight', value: '340 g' },
      { label: 'Battery', value: '5,100 mAh' },
    ],
    sort_rank: 1012,
    image_count: 2,
    released: '2026-03-22',
  },
  {
    handle: 'nimbus-tab-10',
    title: 'Nimbus Tab 10',
    brand: 'Nimbus Mobile',
    category: 'tablets',
    description:
      'A friendly 10-inch tablet for homework, cartoons and video calls with grandparents.\n\n' +
      'Built-in profiles keep each family member’s apps apart, with screen-time limits for the younger ones.',
    options: [
      { title: 'Storage', values: ['64 GB', '128 GB'] },
      { title: 'Colour', values: ['Grey', 'Sea Blue'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-NIM-T10',
      options: [
        { title: 'Storage', values: ['64 GB', '128 GB'], codes: ['64', '128'] },
        { title: 'Colour', values: ['Grey', 'Sea Blue'], codes: ['GRY', 'SEA'] },
      ],
      price: byStorage({ '64 GB': 899, '128 GB': 999 }),
      stock: soldOutAt(1, 22),
    }),
    specs: [
      { label: 'Display', value: '10.1-inch LCD' },
      { label: 'Battery', value: '7,000 mAh' },
      { label: 'Profiles', value: 'Multi-user with parental controls' },
    ],
    sort_rank: 1013,
    image_count: 3,
    released: '2026-05-25',
  },
  {
    handle: 'nimbus-tab-pro-13',
    title: 'Nimbus Tab Pro 13',
    brand: 'Nimbus Mobile',
    category: 'tablets',
    description:
      'A 13-inch tablet with a laptop-class chip, for people who edit photos, take notes in meetings and run two apps side by side.\n\n' +
      'Pair it with a keyboard and it switches to a desktop-style layout with resizable windows.',
    options: [{ title: 'Storage', values: ['256 GB', '512 GB'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-NIM-TP13',
      options: [{ title: 'Storage', values: ['256 GB', '512 GB'], codes: ['256', '512'] }],
      price: byStorage({ '256 GB': 3499, '512 GB': 3999 }),
      stock: 10,
    }),
    specs: [
      { label: 'Display', value: '13-inch OLED, 144 Hz' },
      { label: 'Memory', value: '12 GB RAM' },
      { label: 'Battery', value: '10,200 mAh' },
      { label: 'Ports', value: 'USB-C 3.2 with display out' },
    ],
    sort_rank: 1014,
    collections: ['new-arrivals'],
    image_count: 4,
    released: '2026-11-01',
  },
  {
    handle: 'falconet-kids-tab',
    title: 'Falconet Kids Tab',
    brand: 'Falconet',
    category: 'tablets',
    description:
      'An 8-inch tablet in a chunky foam bumper with a built-in handle, ready for car journeys and the odd tumble.\n\n' +
      'A kids’ mode with approved apps and bedtime limits is on by default; parents unlock the rest with a PIN.',
    options: [{ title: 'Colour', values: ['Coral', 'Sky'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-KID',
      options: [{ title: 'Colour', values: ['Coral', 'Sky'], codes: ['CRL', 'SKY'] }],
      price: 799,
      stock: 28,
    }),
    specs: [
      { label: 'Display', value: '8-inch LCD' },
      { label: 'Case', value: 'Foam bumper with handle and stand' },
      { label: 'Storage', value: '32 GB' },
      { label: 'Battery', value: '5,000 mAh' },
    ],
    sort_rank: 1015,
    sale_percent: 20,
    image_count: 3,
    released: '2026-08-05',
  },
  {
    handle: 'falconet-glide-12',
    title: 'Falconet Glide 12',
    brand: 'Falconet',
    category: 'tablets',
    description:
      'A slim 12-inch tablet with an aluminium body and a screen calibrated for photos and design work.\n\n' +
      'The magnetic edge holds a stylus, and four microphones keep your voice clear on calls.',
    options: [
      { title: 'Storage', values: ['128 GB', '256 GB'] },
      { title: 'Colour', values: ['Graphite', 'Silver'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-GL12',
      options: [
        { title: 'Storage', values: ['128 GB', '256 GB'], codes: ['128', '256'] },
        { title: 'Colour', values: ['Graphite', 'Silver'], codes: ['GRP', 'SLV'] },
      ],
      price: byStorage({ '128 GB': 2299, '256 GB': 2599 }),
      stock: 11,
    }),
    specs: [
      { label: 'Display', value: '12.1-inch LCD, 144 Hz' },
      { label: 'Body', value: 'Aluminium, 5.9 mm' },
      { label: 'Microphones', value: 'Quad array' },
      { label: 'Battery', value: '9,500 mAh' },
    ],
    sort_rank: 1016,
    image_count: 3,
    released: '2026-07-20',
  },
  {
    handle: 'sanad-jotter-tab',
    title: 'Sanad Jotter Tab',
    brand: 'Sanad',
    category: 'tablets',
    description:
      'A 10.5-inch tablet bundled with a pressure-sensitive pen, for lecture notes, quick sketches and signing documents.\n\n' +
      'Handwriting search works in Arabic and English, so last week’s notes are easy to find.',
    options: [],
    variants: [{ options: {}, sku: 'MT-SAN-JOT', price: 1299, stock: 16 }],
    specs: [
      { label: 'Display', value: '10.5-inch LCD, paper-texture finish' },
      { label: 'Pen', value: 'Included, 4,096 pressure levels' },
      { label: 'Storage', value: '128 GB' },
    ],
    sort_rank: 1017,
    image_count: 2,
    released: '2026-04-23',
  },

  // ---------------------------------------------------------------------------------------- mobile-accessories
  {
    handle: 'sanad-65w-charger',
    title: 'Sanad 65W Charger',
    brand: 'Sanad',
    category: 'mobile-accessories',
    description:
      'A compact two-port wall charger that can fill a phone and a tablet at the same time.\n\n' +
      'It uses a UAE three-pin plug and stays cool enough to leave on the bedside table overnight.',
    options: [{ title: 'Pack', values: ['Single', 'Pack of 2'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-SAN-CH65',
      options: [{ title: 'Pack', values: ['Single', 'Pack of 2'], codes: ['X1', 'X2'] }],
      price: (values) => (values.Pack === 'Pack of 2' ? 179 : 99),
      stock: 70,
    }),
    specs: [
      { label: 'Output', value: '65 W max, shared across ports' },
      { label: 'Ports', value: '1 x USB-C, 1 x USB-A' },
      { label: 'Plug', value: 'Type G (three-pin)' },
    ],
    sort_rank: 1018,
    image_count: 2,
    released: '2026-01-25',
  },
  {
    handle: 'sanad-braided-cable',
    title: 'Sanad Braided USB-C Cable',
    brand: 'Sanad',
    category: 'mobile-accessories',
    description:
      'A woven USB-C cable that resists tangles and fraying, with reinforced necks where cables usually fail.\n\n' +
      'It carries fast charging and file transfers, and a hook-and-loop strap keeps it tidy in a bag.',
    options: [
      { title: 'Size', values: ['1 m', '2 m'] },
      { title: 'Colour', values: ['Black', 'White'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'MT-SAN-CBL',
      options: [
        { title: 'Size', values: ['1 m', '2 m'], codes: ['1M', '2M'] },
        { title: 'Colour', values: ['Black', 'White'], codes: ['BLK', 'WHT'] },
      ],
      price: (values) => (values.Size === '2 m' ? 49 : 39),
      stock: soldOutAt(3, 90),
    }),
    specs: [
      { label: 'Connectors', value: 'USB-C to USB-C' },
      { label: 'Power', value: 'Up to 100 W' },
      { label: 'Data', value: 'USB 2.0, 480 Mbps' },
    ],
    sort_rank: 1019,
    image_count: 2,
    released: '2026-02-26',
  },
  {
    handle: 'nimbus-power-bank-20k',
    title: 'Nimbus Power Bank 20K',
    brand: 'Nimbus Mobile',
    category: 'mobile-accessories',
    description:
      'A 20,000 mAh power bank that charges most phones four times over, with a small display showing the charge left.\n\n' +
      'It is within cabin limits for flights, so it can come along on the next trip home.',
    options: [{ title: 'Colour', values: ['Black', 'White'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-NIM-PB20',
      options: [{ title: 'Colour', values: ['Black', 'White'], codes: ['BLK', 'WHT'] }],
      price: 149,
      stock: 45,
    }),
    specs: [
      { label: 'Capacity', value: '20,000 mAh' },
      { label: 'Output', value: '30 W USB-C' },
      { label: 'Weight', value: '360 g' },
      { label: 'Display', value: 'Charge percentage' },
    ],
    sort_rank: 1020,
    image_count: 3,
    released: '2026-03-06',
  },
  {
    handle: 'falconet-clear-shell-case',
    title: 'Falconet Clear Shell Case',
    brand: 'Falconet',
    category: 'mobile-accessories',
    description:
      'A slim, see-through case that shows off the phone’s colour while guarding the corners against drops.\n\n' +
      'An anti-yellowing coating keeps it clear in strong sun, and raised edges protect the camera and screen.',
    options: [{ title: 'Colour', values: ['Clear', 'Smoke', 'Frost'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-CASE',
      options: [{ title: 'Colour', values: ['Clear', 'Smoke', 'Frost'], codes: ['CLR', 'SMK', 'FRS'] }],
      price: 59,
      stock: soldOutAt(2, 80),
    }),
    specs: [
      { label: 'Material', value: 'Polycarbonate back, TPU bumper' },
      { label: 'Drop rating', value: '2 m' },
      { label: 'Fits', value: 'Falconet Hawk Pro' },
    ],
    sort_rank: 1021,
    image_count: 2,
    released: '2026-04-15',
  },
  {
    handle: 'aurora-magnetic-wallet',
    title: 'Aurora Magnetic Wallet',
    brand: 'Aurora',
    category: 'mobile-accessories',
    description:
      'A vegan-leather card wallet that snaps to the back of the phone and holds three cards, including an Emirates ID.\n\n' +
      'The magnets are strong enough for a busy day yet let go cleanly when you tap to pay.',
    options: [{ title: 'Colour', values: ['Sand', 'Midnight', 'Olive'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-WAL',
      options: [{ title: 'Colour', values: ['Sand', 'Midnight', 'Olive'], codes: ['SND', 'MID', 'OLV'] }],
      price: 129,
      stock: 33,
    }),
    specs: [
      { label: 'Capacity', value: 'Up to 3 cards' },
      { label: 'Material', value: 'Vegan leather' },
      { label: 'Fits', value: 'Aurora X5, X5 Lite' },
    ],
    sort_rank: 1022,
    image_count: 3,
    released: '2026-06-10',
  },
  {
    handle: 'falconet-screen-guard',
    title: 'Falconet Glass Screen Guard',
    brand: 'Falconet',
    category: 'mobile-accessories',
    description:
      'Tempered glass that takes the scratches so the screen does not, applied in seconds with the alignment frame.\n\n' +
      'It keeps touch response and fingerprint unlock working just as before.',
    options: [{ title: 'Pack', values: ['Single', 'Pack of 3'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-FAL-GRD',
      options: [{ title: 'Pack', values: ['Single', 'Pack of 3'], codes: ['X1', 'X3'] }],
      price: (values) => (values.Pack === 'Pack of 3' ? 119 : 49),
      stock: 100,
    }),
    specs: [
      { label: 'Hardness', value: '9H tempered glass' },
      { label: 'Thickness', value: '0.33 mm' },
      { label: 'In the box', value: 'Alignment frame, cleaning kit' },
    ],
    sort_rank: 1023,
    image_count: 2,
    released: '2026-05-17',
  },
  {
    handle: 'nimbus-wireless-charging-pad',
    title: 'Nimbus Wireless Charging Pad',
    brand: 'Nimbus Mobile',
    category: 'mobile-accessories',
    description:
      'A low, round pad that charges a phone through most cases: just set it down on the desk or nightstand.\n\n' +
      'A soft status light dims at night, and the rubber ring stops the phone sliding off.',
    options: [],
    variants: [{ options: {}, sku: 'MT-NIM-WPAD', price: 119, stock: 38 }],
    specs: [
      { label: 'Output', value: '15 W' },
      { label: 'Case support', value: 'Up to 5 mm' },
      { label: 'Cable', value: '1 m USB-C included' },
    ],
    sort_rank: 1024,
    image_count: 2,
    released: '2026-08-21',
  },
  {
    handle: 'sanad-car-mount',
    title: 'Sanad Car Vent Mount',
    brand: 'Sanad',
    category: 'mobile-accessories',
    description:
      'A sturdy vent mount that keeps the phone at eye level for navigation on Sheikh Zayed Road and beyond.\n\n' +
      'The clamp opens with one hand, and the heat-tolerant grip holds firm through summer afternoons.',
    options: [],
    variants: [{ options: {}, sku: 'MT-SAN-CARM', price: 89, stock: 52 }],
    specs: [
      { label: 'Fits', value: 'Phones 4.7 to 7 inches' },
      { label: 'Mount', value: 'Air vent hook clip' },
      { label: 'Rotation', value: '360 degrees' },
    ],
    sort_rank: 1025,
    sale_percent: 25,
    image_count: 2,
    released: '2026-09-06',
  },
  {
    handle: 'aurora-slate-keyboard-folio',
    title: 'Aurora Slate Keyboard Folio',
    brand: 'Aurora',
    category: 'mobile-accessories',
    description:
      'A folio cover with a backlit keyboard and trackpad that turns the Slate 11 into a light laptop.\n\n' +
      'It draws power from the tablet, so there is nothing extra to charge, and the keys print both Arabic and English.',
    options: [{ title: 'Colour', values: ['Charcoal', 'Sand'] }],
    variants: matrixVariants({
      skuPrefix: 'MT-AUR-KBF',
      options: [{ title: 'Colour', values: ['Charcoal', 'Sand'], codes: ['CHR', 'SND'] }],
      price: 249,
      stock: 19,
    }),
    specs: [
      { label: 'Layout', value: 'Arabic / English, backlit' },
      { label: 'Connection', value: 'Magnetic pogo pins' },
      { label: 'Fits', value: 'Aurora Slate 11' },
      { label: 'Trackpad', value: 'Multi-touch glass' },
    ],
    sort_rank: 1026,
    image_count: 3,
    released: '2026-07-28',
  },
  {
    handle: 'nimbus-stylus-pen',
    title: 'Nimbus Stylus Pen',
    brand: 'Nimbus Mobile',
    category: 'mobile-accessories',
    description:
      'An active pen with palm rejection and tilt support for notes, sketches and marking up PDFs on Nimbus tablets.\n\n' +
      'It clips magnetically to the side of the tablet and charges while it rests there.',
    options: [],
    variants: [{ options: {}, sku: 'MT-NIM-PEN', price: 199, stock: 27 }],
    specs: [
      { label: 'Pressure levels', value: '4,096' },
      { label: 'Battery', value: 'Up to 10 h' },
      { label: 'Fits', value: 'Nimbus Tab 10, Tab Pro 13' },
    ],
    sort_rank: 1027,
    image_count: 2,
    released: '2026-10-08',
  },
];
