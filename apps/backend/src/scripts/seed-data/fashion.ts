import { type MatrixOption, matrixVariants, type VariantValues } from './helpers';
import type { SeedProduct } from './types';

/**
 * fashion (rank 4) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['fashion'] in rules.ts: 18-20 products including fixtures; 3 sale, 1 featured, 2 new-arrivals, 1 fully out of stock;
 * SKUs start with FA-. Validate with checkCategory('fashion', products).
 */

/**
 * Stock per variant: 0 for each listed option combination (values joined with "/" in option order, e.g. "XL/Clay";
 * "*" = every variant), otherwise a deterministic 4-31 from the variant's position.
 */
function stockExcept(...soldOut: string[]): (values: VariantValues, index: number) => number {
  return (values, index) =>
    soldOut.includes('*') || soldOut.includes(Object.values(values).join('/'))
      ? 0
      : 4 + ((index * 11 + 7) % 28);
}

/** Option definitions for SeedProduct.options (titles and values in display order). */
function optionsOf(matrix: readonly MatrixOption[]): SeedProduct['options'] {
  return matrix.map((o) => ({ title: o.title, values: [...o.values] }));
}

const size = (values: string[], codes?: string[]): MatrixOption => ({
  title: 'Size',
  values,
  ...(codes && { codes }),
});
const colour = (values: string[], codes: string[]): MatrixOption => ({ title: 'Colour', values, codes });

// --- men -------------------------------------------------------------------------------------------------------

const kanduraOptions = [size(['S', 'M', 'L', 'XL', 'XXL']), colour(['White', 'Ivory'], ['WHT', 'IVR'])];
const chinoOptions = [
  size(['30', '32', '34', '36']),
  colour(['Sand', 'Navy', 'Olive'], ['SND', 'NVY', 'OLV']),
];
const teeOptions = [size(['S', 'M', 'L', 'XL']), colour(['Black', 'White', 'Clay'], ['BLK', 'WHT', 'CLY'])];
const overshirtOptions = [size(['S', 'M', 'L', 'XL']), colour(['Sky', 'Stone'], ['SKY', 'STN'])];
const joggerOptions = [size(['S', 'M', 'L', 'XL']), colour(['Charcoal', 'Olive'], ['CHR', 'OLV'])];

// --- women -----------------------------------------------------------------------------------------------------

const abayaOptions = [size(['52', '54', '56', '58']), colour(['Black', 'Mocha'], ['BLK', 'MCH'])];
const dressOptions = [size(['XS', 'S', 'M', 'L']), colour(['Terracotta', 'Teal'], ['TER', 'TEA'])];
const blouseOptions = [size(['XS', 'S', 'M', 'L']), colour(['White', 'Blush'], ['WHT', 'BLS'])];
const hijabOptions = [colour(['Sand', 'Rose', 'Black', 'Grey', 'Navy'], ['SND', 'ROS', 'BLK', 'GRY', 'NVY'])];
const wideLegOptions = [size(['XS', 'S', 'M', 'L']), colour(['Black', 'Cream'], ['BLK', 'CRM'])];
const cardiganOptions = [size(['S', 'M', 'L'])];

// --- bags-accessories ------------------------------------------------------------------------------------------

const toteOptions = [colour(['Tan', 'Black'], ['TAN', 'BLK'])];
const weekenderOptions = [colour(['Khaki', 'Navy'], ['KHK', 'NVY'])];
const pouchOptions = [colour(['Saffron', 'Sage', 'Ink'], ['SAF', 'SAG', 'INK'])];
const beltOptions = [size(['S', 'M', 'L']), colour(['Brown', 'Black'], ['BRN', 'BLK'])];

export const products: readonly SeedProduct[] = [
  {
    handle: 'qamar-classic-kandura',
    title: 'Qamar Classic Kandura',
    brand: 'Qamar',
    category: 'men',
    description:
      'A full-length kandura in a soft, crease-resistant cotton blend that keeps its clean line from morning prayers to a late majlis.\n\n' +
      'The collar sits close without pinching, the cuffs are finished with a neat double stitch, and a hidden side pocket holds a phone and keys.\n\n' +
      'Sizes run from S to XXL; the XXL is cut with extra length for taller frames.',
    options: optionsOf(kanduraOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-QAM-KAN',
      options: kanduraOptions,
      price: (v) => (v.Size === 'XXL' ? 269 : 249),
      stock: stockExcept('XXL/Ivory'),
    }),
    specs: [
      { label: 'Material', value: '70% cotton, 30% polyester' },
      { label: 'Fit', value: 'Regular, full length' },
      { label: 'Collar', value: 'Low band collar' },
      { label: 'Care', value: 'Machine wash 40 °C, iron on medium' },
    ],
    sort_rank: 1401,
    image_count: 3,
    released: '2026-01-13',
  },
  {
    handle: 'marina-loom-stretch-chinos',
    title: 'Marina Loom Stretch Chinos',
    brand: 'Marina Loom',
    category: 'men',
    description:
      'Tapered chinos in a twill with a little stretch, so they move with you on a long drive or a busy day at the office.\n\n' +
      'A brushed inner waistband, deep front pockets and a button-through back pocket make them an easy everyday pair.',
    options: optionsOf(chinoOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-MAR-CHI',
      options: chinoOptions,
      price: 169,
      stock: stockExcept('36/Olive'),
    }),
    specs: [
      { label: 'Material', value: '98% cotton, 2% elastane' },
      { label: 'Fit', value: 'Slim tapered' },
      { label: 'Inside leg', value: '81 cm' },
      { label: 'Care', value: 'Machine wash cold, tumble dry low' },
    ],
    sort_rank: 1402,
    image_count: 3,
    released: '2026-02-06',
  },
  {
    handle: 'souk-street-heavyweight-tee',
    title: 'Souk Street Heavyweight Tee',
    brand: 'Souk Street',
    category: 'men',
    description:
      'A boxy crew-neck tee in thick cotton jersey that holds its shape wash after wash.\n\n' +
      'Dropped shoulders and a slightly cropped body give it a relaxed street fit; wear it alone or under an open overshirt.',
    options: optionsOf(teeOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SOU-TEE',
      options: teeOptions,
      price: 69,
      stock: stockExcept('S/Clay', 'XL/Clay'),
    }),
    specs: [
      { label: 'Material', value: '100% cotton jersey, 240 gsm' },
      { label: 'Fit', value: 'Boxy, dropped shoulder' },
      { label: 'Neckline', value: 'Ribbed crew neck' },
    ],
    sort_rank: 1403,
    sale_percent: 20,
    image_count: 2,
    released: '2026-03-10',
  },
  {
    handle: 'sahara-thread-poplin-overshirt',
    title: 'Sahara Thread Poplin Overshirt',
    brand: 'Sahara Thread',
    category: 'men',
    description:
      'A lightweight poplin overshirt with two chest pockets, made to layer over a tee when the evening breeze comes off the water.\n\n' +
      'Horn-effect buttons and a curved hem mean it also works buttoned up and worn on its own.',
    options: optionsOf(overshirtOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SAH-OVS',
      options: overshirtOptions,
      price: 149,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: '100% cotton poplin' },
      { label: 'Fit', value: 'Relaxed' },
      { label: 'Pockets', value: 'Two buttoned chest pockets' },
      { label: 'Care', value: 'Machine wash 30 °C' },
    ],
    sort_rank: 1404,
    image_count: 2,
    released: '2026-04-11',
  },
  {
    handle: 'souk-street-terry-joggers',
    title: 'Souk Street Terry Joggers',
    brand: 'Souk Street',
    category: 'men',
    description:
      'Soft loopback terry joggers with a drawcord waist and ribbed cuffs, comfortable enough for a long flight home.\n\n' +
      'A zipped back pocket keeps a card safe, and the fabric is light enough for air-conditioned malls and cool winter nights alike.',
    options: optionsOf(joggerOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SOU-JOG',
      options: joggerOptions,
      price: 119,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: '80% cotton, 20% polyester terry' },
      { label: 'Waist', value: 'Elastic with drawcord' },
      { label: 'Pockets', value: 'Two side, one zipped back' },
    ],
    sort_rank: 1405,
    image_count: 2,
    released: '2026-05-13',
  },
  {
    handle: 'qamar-crepe-abaya',
    title: 'Qamar Crepe Abaya',
    brand: 'Qamar',
    category: 'women',
    description:
      'A flowing open-front abaya in a matte crepe that drapes softly and never clings.\n\n' +
      'Fine piping traces the front edges and wide sleeves, and a matching shayla is folded into the box.\n\n' +
      'Sizes are by length in inches, from 52 to 58.',
    options: optionsOf(abayaOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-QAM-ABA',
      options: abayaOptions,
      price: 399,
      stock: stockExcept('58/Mocha'),
    }),
    specs: [
      { label: 'Material', value: 'Crepe, 100% polyester' },
      { label: 'Style', value: 'Open front with piped edges' },
      { label: 'Includes', value: 'Matching shayla' },
      { label: 'Care', value: 'Hand wash or gentle cycle cold' },
    ],
    sort_rank: 1406,
    collections: ['featured'],
    image_count: 4,
    released: '2026-08-17',
  },
  {
    handle: 'marina-loom-tiered-maxi-dress',
    title: 'Marina Loom Tiered Maxi Dress',
    brand: 'Marina Loom',
    category: 'women',
    description:
      'A long tiered dress in airy cotton voile, lined to the knee, with gathered sleeves that fall just past the elbow.\n\n' +
      'The waist ties at the back so you can set the fit, and the full skirt moves beautifully on a walk along the corniche.',
    options: optionsOf(dressOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-MAR-MAX',
      options: dressOptions,
      price: 289,
      stock: stockExcept('XS/Teal'),
    }),
    specs: [
      { label: 'Material', value: '100% cotton voile, cotton lining' },
      { label: 'Length', value: 'Ankle' },
      { label: 'Sleeve', value: 'Three-quarter, gathered' },
      { label: 'Care', value: 'Machine wash cold, line dry' },
    ],
    sort_rank: 1407,
    sale_percent: 15,
    image_count: 3,
    released: '2026-06-22',
  },
  {
    handle: 'sahara-thread-linen-blouse',
    title: 'Sahara Thread Linen Blouse',
    brand: 'Sahara Thread',
    category: 'women',
    description:
      'A loose linen blouse with a band collar and a long back hem that covers well over trousers.\n\n' +
      'The washed linen is soft from the first wear and only gets better, and covered buttons keep the front tidy.',
    options: optionsOf(blouseOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SAH-BLO',
      options: blouseOptions,
      price: 139,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: '100% washed linen' },
      { label: 'Fit', value: 'Relaxed, longer back hem' },
      { label: 'Collar', value: 'Band collar' },
    ],
    sort_rank: 1408,
    image_count: 2,
    released: '2026-07-16',
  },
  {
    handle: 'qamar-modal-hijab',
    title: 'Qamar Modal Hijab',
    brand: 'Qamar',
    category: 'women',
    description:
      'A soft, breathable modal hijab with a light grip that stays in place without pins slipping.\n\n' +
      'Generous in size for easy styling, it comes in five everyday shades that pair with any abaya.',
    options: optionsOf(hijabOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-QAM-HIJ',
      options: hijabOptions,
      price: 49,
      stock: stockExcept('Grey'),
    }),
    specs: [
      { label: 'Material', value: '95% modal, 5% elastane' },
      { label: 'Size', value: '180 × 70 cm' },
      { label: 'Finish', value: 'Light grip, no pilling' },
    ],
    sort_rank: 1409,
    image_count: 2,
    released: '2026-03-26',
  },
  {
    handle: 'souk-street-wide-leg-trousers',
    title: 'Souk Street Wide-Leg Trousers',
    brand: 'Souk Street',
    category: 'women',
    description:
      'High-waisted wide-leg trousers in a fluid twill with pressed front creases.\n\n' +
      'An elasticated back waist keeps them comfortable all day, and the full leg skims the floor with a low heel.',
    options: optionsOf(wideLegOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SOU-WLT',
      options: wideLegOptions,
      price: 159,
      stock: stockExcept('XS/Cream'),
    }),
    specs: [
      { label: 'Material', value: '100% viscose twill' },
      { label: 'Rise', value: 'High' },
      { label: 'Waist', value: 'Flat front, elastic back' },
      { label: 'Care', value: 'Gentle cycle cold' },
    ],
    sort_rank: 1410,
    image_count: 3,
    released: '2026-09-02',
  },
  {
    handle: 'marina-loom-rib-knit-cardigan',
    title: 'Marina Loom Rib Knit Cardigan',
    brand: 'Marina Loom',
    category: 'women',
    description:
      'A long rib-knit cardigan in a cotton and cashmere-feel blend, ideal against strong air conditioning.\n\n' +
      'Patch pockets and a relaxed shawl collar make it the layer you leave on the back of your chair.',
    options: optionsOf(cardiganOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-MAR-CAR',
      options: cardiganOptions,
      price: 199,
      stock: stockExcept('L'),
    }),
    specs: [
      { label: 'Material', value: '60% cotton, 40% acrylic' },
      { label: 'Length', value: 'Mid-thigh' },
      { label: 'Pockets', value: 'Two patch pockets' },
    ],
    sort_rank: 1411,
    image_count: 2,
    released: '2026-10-20',
  },
  {
    handle: 'qamar-pebbled-leather-tote',
    title: 'Qamar Pebbled Leather Tote',
    brand: 'Qamar',
    category: 'bags-accessories',
    description:
      'A structured tote in pebbled leather, roomy enough for a laptop, a prayer mat and the day in between.\n\n' +
      'A zipped inner pocket, two slip pockets and a magnetic top closure keep things in order, and the handles sit comfortably on the shoulder.',
    options: optionsOf(toteOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-QAM-TOT',
      options: toteOptions,
      price: 449,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: 'Pebbled cowhide leather' },
      { label: 'Dimensions', value: '38 × 29 × 14 cm' },
      { label: 'Laptop fit', value: 'Up to 14 inches' },
      { label: 'Closure', value: 'Magnetic snap' },
    ],
    sort_rank: 1412,
    collections: ['new-arrivals'],
    image_count: 4,
    released: '2026-11-13',
  },
  {
    handle: 'sahara-thread-canvas-weekender',
    title: 'Sahara Thread Canvas Weekender',
    brand: 'Sahara Thread',
    category: 'bags-accessories',
    description:
      'A waxed canvas holdall sized for a weekend in the mountains or a short hop to the coast.\n\n' +
      'Leather trims, a padded shoulder strap and a separate shoe compartment make packing simple.',
    options: optionsOf(weekenderOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SAH-WKD',
      options: weekenderOptions,
      price: 299,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: 'Waxed cotton canvas, leather trims' },
      { label: 'Capacity', value: '40 litres' },
      { label: 'Dimensions', value: '52 × 30 × 26 cm' },
      { label: 'Compartments', value: 'Main, shoe pocket, two inner slips' },
    ],
    sort_rank: 1413,
    image_count: 3,
    released: '2026-05-29',
  },
  {
    handle: 'souk-street-crossbody-pouch',
    title: 'Souk Street Crossbody Pouch',
    brand: 'Souk Street',
    category: 'bags-accessories',
    description:
      'A compact nylon crossbody that holds a phone, cards and keys close for a busy market or a stadium night.\n\n' +
      'The strap adjusts to wear across the chest or over one shoulder, and a water-repellent finish shrugs off a spilled drink.',
    options: optionsOf(pouchOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-SOU-PCH',
      options: pouchOptions,
      price: 99,
      stock: stockExcept('Ink'),
    }),
    specs: [
      { label: 'Material', value: 'Recycled nylon, water-repellent' },
      { label: 'Dimensions', value: '22 × 14 × 6 cm' },
      { label: 'Strap', value: 'Adjustable, 70-130 cm' },
    ],
    sort_rank: 1414,
    sale_percent: 25,
    image_count: 2,
    released: '2026-02-22',
  },
  {
    handle: 'marina-loom-woven-belt',
    title: 'Marina Loom Woven Belt',
    brand: 'Marina Loom',
    category: 'bags-accessories',
    description:
      'A braided stretch belt with a brushed metal buckle, finished in leather at both ends.\n\n' +
      'Because the weave flexes, the prong fits anywhere along it, so the belt sits right with chinos or a dress.',
    options: optionsOf(beltOptions),
    variants: matrixVariants({
      skuPrefix: 'FA-MAR-BLT',
      options: beltOptions,
      price: 79,
      stock: stockExcept(),
    }),
    specs: [
      { label: 'Material', value: 'Elastic braid, leather ends' },
      { label: 'Width', value: '3.5 cm' },
      { label: 'Buckle', value: 'Brushed metal' },
      { label: 'Sizes', value: 'S 85 cm, M 95 cm, L 105 cm' },
    ],
    sort_rank: 1415,
    image_count: 2,
    released: '2026-07-24',
  },
  {
    handle: 'qamar-printed-silk-scarf',
    title: 'Qamar Printed Silk Scarf',
    brand: 'Qamar',
    category: 'bags-accessories',
    description:
      'A square silk twill scarf printed with a pattern drawn from old dhow sails and desert stars.\n\n' +
      'Hand-rolled edges give it a soft finish; tie it at the neck, on a bag handle or loosely over the hair.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'FA-QAM-SCF', options: [], price: 189, stock: 14 }),
    specs: [
      { label: 'Material', value: '100% silk twill' },
      { label: 'Size', value: '90 × 90 cm' },
      { label: 'Edges', value: 'Hand-rolled' },
    ],
    sort_rank: 1416,
    image_count: 3,
    released: '2026-09-26',
  },
  {
    handle: 'sahara-thread-slim-card-wallet',
    title: 'Sahara Thread Slim Card Wallet',
    brand: 'Sahara Thread',
    category: 'bags-accessories',
    description:
      'A slim vegetable-tanned leather card holder with four slots and a centre pocket for folded notes.\n\n' +
      'It slips into a front pocket without a bulge and darkens to a rich patina over the months.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'FA-SAH-WAL', options: [], price: 89, stock: stockExcept('*') }),
    specs: [
      { label: 'Material', value: 'Vegetable-tanned leather' },
      { label: 'Capacity', value: '4 card slots, 1 centre pocket' },
      { label: 'Dimensions', value: '10.5 × 7.5 cm' },
    ],
    sort_rank: 1417,
    image_count: 2,
    released: '2026-04-27',
  },
  {
    handle: 'souk-street-cotton-bucket-hat',
    title: 'Souk Street Cotton Bucket Hat',
    brand: 'Souk Street',
    category: 'bags-accessories',
    description:
      'A washed cotton bucket hat with a wide, soft brim that shades the eyes on a beach afternoon.\n\n' +
      'It folds flat into a bag and has small eyelets around the crown to let the heat out.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'FA-SOU-HAT', options: [], price: 59, stock: 22 }),
    specs: [
      { label: 'Material', value: '100% washed cotton twill' },
      { label: 'Brim', value: '6 cm, stitched' },
      { label: 'Fit', value: 'One size, 58 cm' },
    ],
    sort_rank: 1418,
    image_count: 2,
    released: '2026-10-04',
  },
];
