import { matrixVariants } from './helpers';
import type { SeedProduct } from './types';

/**
 * electronics (rank 1) products for the full seed, excluding fixtures (they live in fixtures.ts).
 * Quota: CATEGORY_QUOTAS['electronics'] in rules.ts: 18-20 products including fixtures; 3 sale, 2 featured, 1 new-arrivals, 1 fully out of stock;
 * SKUs start with EL-. Validate with checkCategory('electronics', products).
 *
 * With the halo-buds-pro fixture: 19 products (audio 7, wearables 6, smart-home 6); sale = halo-buds-pro,
 * halo-dhow-portable-speaker, pulsewear-meridian-smartwatch; featured = halo-buds-pro, halo-crest-over-ear-headphones;
 * new-arrivals = pulsewear-nightjar-smart-ring; fully out of stock = pulsewear-wadi-trail-gps-watch.
 * 4 of 41 variants have stock 0. All names and copy are invented.
 */
export const products: readonly SeedProduct[] = [
  // ----- audio -----
  {
    handle: 'halo-crest-over-ear-headphones',
    title: 'Halo Crest Over-Ear Headphones',
    brand: 'Halo Audio',
    category: 'audio',
    description:
      'Closed-back headphones with deep, cushioned ear cups and adaptive noise cancelling that softens the drone of a long-haul cabin.\n\n' +
      'The headband folds flat into a zipped case, and a ten-minute top-up gives about five hours of listening.\n\n' +
      'Touch controls on the right cup handle volume, tracks and calls without reaching for your phone.',
    options: [{ title: 'Colour', values: ['Graphite', 'Pearl', 'Desert Rose'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-HALO-CREST',
      options: [
        { title: 'Colour', values: ['Graphite', 'Pearl', 'Desert Rose'], codes: ['GRA', 'PRL', 'DRS'] },
      ],
      price: 899,
      stock: ({ Colour }) => (Colour === 'Graphite' ? 24 : 12),
    }),
    specs: [
      { label: 'Noise cancelling', value: 'Adaptive, three levels' },
      { label: 'Battery', value: 'Up to 40 h' },
      { label: 'Drivers', value: '40 mm dynamic' },
      { label: 'Weight', value: '265 g' },
    ],
    sort_rank: 1101,
    collections: ['featured'],
    image_count: 4,
    released: '2026-03-15',
  },
  {
    handle: 'halo-dhow-portable-speaker',
    title: 'Halo Dhow Portable Speaker',
    brand: 'Halo Audio',
    category: 'audio',
    description:
      'A rugged, rounded speaker that fills a beach picnic or a rooftop dinner with clear, room-sized sound.\n\n' +
      'It shrugs off sand and splashes, floats if it slips into the pool, and a loop strap clips it to a bag.',
    options: [{ title: 'Colour', values: ['Sand', 'Teal', 'Charcoal'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-HALO-DHOW',
      options: [{ title: 'Colour', values: ['Sand', 'Teal', 'Charcoal'], codes: ['SND', 'TEL', 'CHR'] }],
      price: 349,
      stock: ({ Colour }) => (Colour === 'Teal' ? 18 : 30),
    }),
    specs: [
      { label: 'Battery', value: 'Up to 16 h' },
      { label: 'Water resistance', value: 'IP67, floats' },
      { label: 'Pairing', value: 'Two speakers in stereo' },
    ],
    sort_rank: 1102,
    sale_percent: 15,
    image_count: 3,
    released: '2026-05-02',
  },
  {
    handle: 'halo-majlis-soundbar',
    title: 'Halo Majlis Soundbar',
    brand: 'Halo Audio',
    category: 'audio',
    description:
      'A slim soundbar that sits under the television and lifts dialogue clear of the music and effects.\n\n' +
      'A night mode keeps explosions in check after the children are asleep, and one cable connects it to the TV.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'EL-HALO-MAJLIS', options: [], price: 1299, stock: 9 }),
    specs: [
      { label: 'Channels', value: '3.1 with built-in subwoofer' },
      { label: 'Connection', value: 'HDMI ARC, optical, Bluetooth' },
      { label: 'Width', value: '96 cm' },
    ],
    sort_rank: 1103,
    image_count: 3,
    released: '2026-01-26',
  },
  {
    handle: 'halo-lumen-earbuds',
    title: 'Halo Lumen Earbuds',
    brand: 'Halo Audio',
    category: 'audio',
    description:
      'Light, stemless earbuds for everyday listening, shaped to sit flush in the ear on a busy commute.\n\n' +
      'The compact case charges over USB-C and slips into a coin pocket.',
    options: [{ title: 'Colour', values: ['Ivory', 'Midnight', 'Sage'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-HALO-LUMEN',
      options: [{ title: 'Colour', values: ['Ivory', 'Midnight', 'Sage'], codes: ['IVR', 'MID', 'SAG'] }],
      price: 249,
      stock: ({ Colour }) => (Colour === 'Sage' ? 15 : 35),
    }),
    specs: [
      { label: 'Battery', value: '6 h buds, 24 h with case' },
      { label: 'Water resistance', value: 'IPX4' },
      { label: 'Charging', value: 'USB-C' },
    ],
    sort_rank: 1104,
    image_count: 3,
    released: '2026-02-11',
  },
  {
    handle: 'sanad-sprint-earbuds',
    title: 'Sanad Sprint Earbuds',
    brand: 'Sanad',
    category: 'audio',
    description:
      'Sport earbuds with soft ear hooks that stay put through hill repeats and a sweaty gym session.\n\n' +
      'A quick press on either bud pauses the music, and the sweat-resistant finish wipes clean after a run.',
    options: [{ title: 'Colour', values: ['Black', 'White'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-SANAD-SPRINT',
      options: [{ title: 'Colour', values: ['Black', 'White'], codes: ['BLK', 'WHT'] }],
      price: 199,
      stock: ({ Colour }) => (Colour === 'Black' ? 45 : 38),
    }),
    specs: [
      { label: 'Fit', value: 'Flexible ear hooks' },
      { label: 'Battery', value: '9 h buds, 30 h with case' },
      { label: 'Water resistance', value: 'IPX5' },
    ],
    sort_rank: 1105,
    image_count: 2,
    released: '2026-04-16',
  },
  {
    handle: 'sanad-wired-earphones',
    title: 'Sanad Wired Earphones',
    brand: 'Sanad',
    category: 'audio',
    description:
      'Simple USB-C earphones with an inline microphone and a braided cable that resists tangles in a bag.\n\n' +
      'No pairing and no charging: plug them in for calls, lectures or a podcast on the bus.',
    options: [{ title: 'Pack', values: ['Single', 'Twin pack'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-SANAD-WIRED',
      options: [{ title: 'Pack', values: ['Single', 'Twin pack'], codes: ['1', '2'] }],
      price: ({ Pack }) => (Pack === 'Single' ? 99 : 179),
      stock: ({ Pack }) => (Pack === 'Single' ? 60 : 25),
    }),
    specs: [
      { label: 'Connector', value: 'USB-C' },
      { label: 'Cable', value: '1.2 m, braided' },
      { label: 'Microphone', value: 'Inline, with volume buttons' },
    ],
    sort_rank: 1106,
    image_count: 2,
    released: '2026-01-10',
  },

  // ----- wearables -----
  {
    handle: 'pulsewear-meridian-smartwatch',
    title: 'Pulsewear Meridian Smartwatch',
    brand: 'Pulsewear',
    category: 'wearables',
    description:
      'An everyday smartwatch with a bright always-on display, heart-rate tracking and over a hundred workout modes.\n\n' +
      'Prayer-time and qibla faces are built in, and notifications arrive with a gentle tap on the wrist.\n\n' +
      'The case comes in two sizes with a soft sport strap that swaps out in seconds.',
    options: [
      { title: 'Size', values: ['41 mm', '45 mm'] },
      { title: 'Colour', values: ['Onyx', 'Silver'] },
    ],
    variants: matrixVariants({
      skuPrefix: 'EL-PW-MERIDIAN',
      options: [
        { title: 'Size', values: ['41 mm', '45 mm'], codes: ['41', '45'] },
        { title: 'Colour', values: ['Onyx', 'Silver'], codes: ['ONX', 'SLV'] },
      ],
      price: ({ Size }) => (Size === '41 mm' ? 1199 : 1299),
      stock: (_values, index) => [12, 10, 0, 7][index] ?? 0,
    }),
    specs: [
      { label: 'Display', value: 'AMOLED, always-on' },
      { label: 'Battery', value: 'Up to 4 days' },
      { label: 'Water resistance', value: '5 ATM' },
      { label: 'Sensors', value: 'Heart rate, SpO2, GPS' },
    ],
    sort_rank: 1107,
    sale_percent: 10,
    image_count: 4,
    released: '2026-08-06',
  },
  {
    handle: 'pulsewear-cadence-fitness-band',
    title: 'Pulsewear Cadence Fitness Band',
    brand: 'Pulsewear',
    category: 'wearables',
    description:
      'A slim band that counts steps, tracks sleep and nudges you to stand up when the afternoon drags on.\n\n' +
      'Two weeks between charges means you can forget about it on a long trip.',
    options: [{ title: 'Colour', values: ['Black', 'Coral', 'Mint'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-PW-CADENCE',
      options: [{ title: 'Colour', values: ['Black', 'Coral', 'Mint'], codes: ['BLK', 'CRL', 'MNT'] }],
      price: 249,
      stock: ({ Colour }) => (Colour === 'Black' ? 40 : 22),
    }),
    specs: [
      { label: 'Battery', value: 'Up to 14 days' },
      { label: 'Tracking', value: 'Steps, sleep, heart rate' },
      { label: 'Water resistance', value: '5 ATM' },
    ],
    sort_rank: 1108,
    image_count: 3,
    released: '2026-02-27',
  },
  {
    handle: 'pulsewear-wadi-trail-gps-watch',
    title: 'Pulsewear Wadi Trail GPS Watch',
    brand: 'Pulsewear',
    category: 'wearables',
    description:
      'A tough outdoor watch with dual-band GPS and offline route maps for wadi hikes and desert runs.\n\n' +
      'The sapphire lens and titanium bezel take knocks on the rocks, and the battery lasts a long weekend of tracking.',
    options: [{ title: 'Colour', values: ['Slate', 'Olive'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-PW-WADI',
      options: [{ title: 'Colour', values: ['Slate', 'Olive'], codes: ['SLT', 'OLV'] }],
      price: 1799,
      stock: 0,
    }),
    specs: [
      { label: 'GPS', value: 'Dual-band, offline maps' },
      { label: 'Battery', value: 'Up to 60 h with GPS' },
      { label: 'Lens', value: 'Sapphire' },
      { label: 'Water resistance', value: '10 ATM' },
    ],
    sort_rank: 1109,
    image_count: 3,
    released: '2026-05-18',
  },
  {
    handle: 'pulsewear-nightjar-smart-ring',
    title: 'Pulsewear Nightjar Smart Ring',
    brand: 'Pulsewear',
    category: 'wearables',
    description:
      'A lightweight titanium ring that reads sleep, resting heart rate and skin temperature without a screen.\n\n' +
      'It is comfortable enough to wear all night, and the morning summary shows how well you recovered.',
    options: [{ title: 'Size', values: ['8', '9', '10', '11'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-PW-NIGHTJAR',
      options: [{ title: 'Size', values: ['8', '9', '10', '11'] }],
      price: 899,
      stock: ({ Size }) => (Size === '11' ? 0 : 8),
    }),
    specs: [
      { label: 'Material', value: 'Titanium' },
      { label: 'Battery', value: 'Up to 6 days' },
      { label: 'Sensors', value: 'Heart rate, temperature, motion' },
    ],
    sort_rank: 1110,
    collections: ['new-arrivals'],
    image_count: 2,
    released: '2026-11-10',
  },
  {
    handle: 'sanad-junior-smartwatch',
    title: 'Sanad Junior Smartwatch',
    brand: 'Sanad',
    category: 'wearables',
    description:
      'A first watch for school-age children with calls to approved contacts, a step goal and a class-time quiet mode.\n\n' +
      'Parents set everything from a phone app, and the soft strap is gentle on small wrists.',
    options: [{ title: 'Colour', values: ['Blue', 'Pink'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-SANAD-JUNIOR',
      options: [{ title: 'Colour', values: ['Blue', 'Pink'], codes: ['BLU', 'PNK'] }],
      price: 299,
      stock: ({ Colour }) => (Colour === 'Blue' ? 30 : 28),
    }),
    specs: [
      { label: 'Calls', value: 'Approved contacts only' },
      { label: 'Battery', value: 'Up to 3 days' },
      { label: 'Age', value: '6 years and up' },
    ],
    sort_rank: 1111,
    image_count: 2,
    released: '2026-07-05',
  },
  {
    handle: 'pulsewear-hush-sleep-band',
    title: 'Pulsewear Hush Sleep Band',
    brand: 'Pulsewear',
    category: 'wearables',
    description:
      'A soft fabric headband with flat built-in speakers for falling asleep to calm sounds without earbuds.\n\n' +
      'It tracks sleep stages overnight and wakes you with a slow rise of gentle tones.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'EL-PW-HUSH', options: [], price: 399, stock: 18 }),
    specs: [
      { label: 'Speakers', value: 'Flat, removable' },
      { label: 'Battery', value: 'Up to 12 h' },
      { label: 'Fabric', value: 'Washable knit' },
    ],
    sort_rank: 1112,
    image_count: 2,
    released: '2026-09-23',
  },

  // ----- smart-home -----
  {
    handle: 'mirage-glow-smart-bulb',
    title: 'Mirage Glow Smart Bulb',
    brand: 'Mirage Home',
    category: 'smart-home',
    description:
      'A colour-changing bulb that shifts from warm evening light to cool daylight on a schedule you set.\n\n' +
      'It screws into a standard fitting and connects straight to home Wi-Fi, with no hub needed.',
    options: [{ title: 'Pack', values: ['Single', '4-pack'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-MIR-GLOW',
      options: [{ title: 'Pack', values: ['Single', '4-pack'], codes: ['1', '4'] }],
      price: ({ Pack }) => (Pack === 'Single' ? 79 : 269),
      stock: ({ Pack }) => (Pack === 'Single' ? 120 : 45),
    }),
    specs: [
      { label: 'Fitting', value: 'E27' },
      { label: 'Brightness', value: '806 lumens' },
      { label: 'Colours', value: '16 million, tunable white' },
    ],
    sort_rank: 1113,
    image_count: 2,
    released: '2026-03-31',
  },
  {
    handle: 'mirage-lookout-indoor-camera',
    title: 'Mirage Lookout Indoor Camera',
    brand: 'Mirage Home',
    category: 'smart-home',
    description:
      'A small indoor camera that sends a clip to your phone when it spots movement in the living room.\n\n' +
      'A privacy shutter closes the lens when you are home, and clips stay on a card inside the camera.',
    options: [{ title: 'Pack', values: ['Single', 'Twin pack'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-MIR-LOOKOUT',
      options: [{ title: 'Pack', values: ['Single', 'Twin pack'], codes: ['1', '2'] }],
      price: ({ Pack }) => (Pack === 'Single' ? 249 : 449),
      stock: ({ Pack }) => (Pack === 'Single' ? 35 : 15),
    }),
    specs: [
      { label: 'Video', value: '2K, night vision' },
      { label: 'Storage', value: 'microSD up to 256 GB' },
      { label: 'Privacy', value: 'Physical lens shutter' },
    ],
    sort_rank: 1114,
    image_count: 3,
    released: '2026-06-11',
  },
  {
    handle: 'mirage-smart-plug',
    title: 'Mirage Smart Plug',
    brand: 'Mirage Home',
    category: 'smart-home',
    description:
      'A compact UK-style plug that switches a lamp, kettle or fan on a timer, or from your phone on the way home.\n\n' +
      'It shows how much energy each appliance uses, so you can spot what is running up the bill.',
    options: [{ title: 'Pack', values: ['Single', '3-pack'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-MIR-PLUG',
      options: [{ title: 'Pack', values: ['Single', '3-pack'], codes: ['1', '3'] }],
      price: ({ Pack }) => (Pack === 'Single' ? 89 : 229),
      stock: ({ Pack }) => (Pack === 'Single' ? 80 : 40),
    }),
    specs: [
      { label: 'Socket', value: 'Type G (UK style)' },
      { label: 'Maximum load', value: '13 A' },
      { label: 'Energy monitoring', value: 'Yes' },
    ],
    sort_rank: 1115,
    image_count: 2,
    released: '2026-07-21',
  },
  {
    handle: 'mirage-courtyard-smart-speaker',
    title: 'Mirage Courtyard Smart Speaker',
    brand: 'Mirage Home',
    category: 'smart-home',
    description:
      'A fabric-wrapped speaker that runs your lights, plugs and cameras by voice in Arabic or English.\n\n' +
      'It plays music around the house, and a microphone switch on the back mutes it whenever you like.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'EL-MIR-COURTYARD', options: [], price: 499, stock: 22 }),
    specs: [
      { label: 'Languages', value: 'Arabic, English' },
      { label: 'Speaker', value: '2 in woofer, 2 tweeters' },
      { label: 'Microphone', value: 'Four-mic array, mute switch' },
      { label: 'Connection', value: 'Wi-Fi, Bluetooth' },
    ],
    sort_rank: 1116,
    image_count: 3,
    released: '2026-08-22',
  },
  {
    handle: 'mirage-threshold-video-doorbell',
    title: 'Mirage Threshold Video Doorbell',
    brand: 'Mirage Home',
    category: 'smart-home',
    description:
      'A video doorbell that lets you see and speak to couriers from anywhere, even when you are out.\n\n' +
      'A wide, tall view shows parcels left on the step, and the heat-tolerant body is built for summer at the villa gate.',
    options: [{ title: 'Colour', values: ['Black', 'Silver'] }],
    variants: matrixVariants({
      skuPrefix: 'EL-MIR-THRESHOLD',
      options: [{ title: 'Colour', values: ['Black', 'Silver'], codes: ['BLK', 'SLV'] }],
      price: 699,
      stock: ({ Colour }) => (Colour === 'Black' ? 14 : 6),
    }),
    specs: [
      { label: 'Video', value: '1536p, head-to-toe view' },
      { label: 'Power', value: 'Wired or rechargeable battery' },
      { label: 'Operating temperature', value: 'Up to 55 °C' },
    ],
    sort_rank: 1117,
    image_count: 3,
    released: '2026-09-07',
  },
  {
    handle: 'sanad-room-climate-sensor',
    title: 'Sanad Room Climate Sensor',
    brand: 'Sanad',
    category: 'smart-home',
    description:
      'A small sensor that tracks temperature and humidity so you know when the bedroom needs the AC.\n\n' +
      'It sticks to a wall or stands on a shelf, and alerts you if the reading moves outside your range.',
    options: [],
    variants: matrixVariants({ skuPrefix: 'EL-SANAD-CLIMATE', options: [], price: 129, stock: 50 }),
    specs: [
      { label: 'Measures', value: 'Temperature, humidity' },
      { label: 'Battery', value: 'Up to 12 months' },
      { label: 'Display', value: 'E-ink' },
    ],
    sort_rank: 1118,
    image_count: 2,
    released: '2026-10-09',
  },
];
