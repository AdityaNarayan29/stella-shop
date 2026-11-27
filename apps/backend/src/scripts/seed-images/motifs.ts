import type { SeedImageMotif } from '../seed-data/types';

/** Dark ink for outlines and shading; used at low opacity so it reads on every tint. */
const INK = '#14110f';

const shade = (opacity: number) => `fill="${INK}" fill-opacity="${opacity}"`;
const outline = `stroke="${INK}" stroke-opacity="0.35" stroke-width="4" stroke-linejoin="round"`;

/**
 * One simple, text-free shape per leaf-category motif, drawn in a 400×400 box centred on (200, 200) and filled
 * with `tint`. Changing any shape is a generator change: bump SEED_COMMERCE.image_generator_version.
 */
const MOTIFS: Record<SeedImageMotif, (tint: string) => string> = {
  phone: (t) =>
    `<rect x="140" y="60" width="120" height="280" rx="22" fill="${t}" ${outline}/>` +
    `<rect x="152" y="84" width="96" height="220" rx="8" ${shade(0.25)}/>` +
    `<circle cx="200" cy="322" r="8" ${shade(0.3)}/>`,
  tablet: (t) =>
    `<rect x="80" y="90" width="240" height="220" rx="20" fill="${t}" ${outline}/>` +
    `<rect x="98" y="108" width="204" height="184" rx="8" ${shade(0.25)}/>`,
  cable: (t) =>
    `<path d="M140 290 C140 170 260 230 260 110" fill="none" stroke="${t}" stroke-width="18" stroke-linecap="round"/>` +
    `<rect x="115" y="280" width="50" height="70" rx="8" fill="${t}" ${outline}/>` +
    `<rect x="235" y="50" width="50" height="70" rx="8" fill="${t}" ${outline}/>`,
  headphones: (t) =>
    `<path d="M110 230 A90 90 0 0 1 290 230" fill="none" stroke="${t}" stroke-width="22" stroke-linecap="round"/>` +
    `<rect x="88" y="200" width="52" height="100" rx="20" fill="${t}" ${outline}/>` +
    `<rect x="260" y="200" width="52" height="100" rx="20" fill="${t}" ${outline}/>`,
  watch: (t) =>
    `<rect x="165" y="60" width="70" height="280" rx="16" fill="${t}" ${outline}/>` +
    `<rect x="165" y="60" width="70" height="280" rx="16" ${shade(0.2)}/>` +
    `<circle cx="200" cy="200" r="76" fill="${t}" ${outline}/>` +
    `<circle cx="200" cy="200" r="58" ${shade(0.25)}/>`,
  speaker: (t) =>
    `<rect x="130" y="80" width="140" height="240" rx="48" fill="${t}" ${outline}/>` +
    `<circle cx="200" cy="160" r="26" ${shade(0.25)}/>` +
    `<circle cx="200" cy="250" r="40" ${shade(0.25)}/>`,
  pan: (t) =>
    `<rect x="260" y="195" width="130" height="30" rx="15" fill="${t}" ${outline}/>` +
    `<circle cx="160" cy="210" r="110" fill="${t}" ${outline}/>` +
    `<circle cx="160" cy="210" r="84" ${shade(0.2)}/>`,
  vase: (t) =>
    `<path d="M170 70 h60 v34 q70 50 60 140 q-10 70 -60 86 h-60 q-50 -16 -60 -86 q-10 -90 60 -140 z" fill="${t}" ${outline}/>` +
    `<rect x="170" y="70" width="60" height="16" ${shade(0.25)}/>`,
  kettle: (t) =>
    `<path d="M120 320 L140 150 h120 L280 320 z" fill="${t}" ${outline}/>` +
    `<path d="M140 190 L80 140" stroke="${t}" stroke-width="20" stroke-linecap="round"/>` +
    `<path d="M265 160 q70 10 40 110" fill="none" stroke="${t}" stroke-width="18" stroke-linecap="round"/>` +
    `<rect x="170" y="120" width="60" height="30" rx="10" ${shade(0.3)}/>`,
  bottle: (t) =>
    `<rect x="175" y="64" width="50" height="50" rx="6" ${shade(0.55)}/>` +
    `<rect x="186" y="112" width="28" height="30" fill="${t}" ${outline}/>` +
    `<rect x="120" y="140" width="160" height="196" rx="26" fill="${t}" ${outline}/>` +
    `<rect x="150" y="190" width="100" height="90" rx="10" ${shade(0.15)}/>`,
  jar: (t) =>
    `<rect x="120" y="150" width="160" height="160" rx="30" fill="${t}" ${outline}/>` +
    `<rect x="108" y="108" width="184" height="54" rx="12" ${shade(0.45)}/>`,
  lipstick: (t) =>
    `<path d="M172 176 V108 L228 80 V176 z" fill="${t}" ${outline}/>` +
    `<rect x="164" y="170" width="72" height="56" rx="4" ${shade(0.35)}/>` +
    `<rect x="156" y="222" width="88" height="122" rx="8" ${shade(0.6)}/>`,
  shirt: (t) =>
    `<path d="M150 80 L90 110 L60 190 L110 205 L120 170 V330 H280 V170 L290 205 L340 190 L310 110 L250 80 Q200 120 150 80 z" fill="${t}" ${outline}/>` +
    `<path d="M200 105 V330" fill="none" stroke="${INK}" stroke-opacity="0.25" stroke-width="4"/>`,
  dress: (t) =>
    `<path d="M165 60 L180 60 Q200 90 220 60 L235 60 L250 160 L310 340 H90 L150 160 z" fill="${t}" ${outline}/>` +
    `<rect x="150" y="150" width="100" height="18" ${shade(0.25)}/>`,
  bag: (t) =>
    `<path d="M150 160 V120 a50 50 0 0 1 100 0 V160" fill="none" stroke="${t}" stroke-width="16"/>` +
    `<rect x="100" y="150" width="200" height="180" rx="20" fill="${t}" ${outline}/>` +
    `<rect x="100" y="150" width="200" height="40" rx="20" ${shade(0.2)}/>`,
  blocks: (t) =>
    `<rect x="90" y="230" width="110" height="90" rx="8" fill="${t}" ${outline}/>` +
    `<rect x="200" y="230" width="110" height="90" rx="8" fill="${t}" ${outline}/>` +
    `<rect x="200" y="230" width="110" height="90" rx="8" ${shade(0.2)}/>` +
    `<rect x="145" y="140" width="110" height="90" rx="8" fill="${t}" ${outline}/>` +
    `<rect x="165" y="118" width="26" height="22" rx="4" fill="${t}"/>` +
    `<rect x="209" y="118" width="26" height="22" rx="4" fill="${t}"/>`,
  'bottle-baby': (t) =>
    `<path d="M180 120 Q180 70 200 64 Q220 70 220 120 z" ${shade(0.4)}/>` +
    `<rect x="160" y="116" width="80" height="36" rx="8" fill="${t}" ${outline}/>` +
    `<rect x="150" y="150" width="100" height="190" rx="30" fill="${t}" ${outline}/>` +
    `<rect x="150" y="250" width="100" height="90" rx="30" ${shade(0.15)}/>`,
  dumbbell: (t) =>
    `<rect x="110" y="188" width="180" height="24" rx="10" ${shade(0.5)}/>` +
    `<rect x="70" y="130" width="50" height="140" rx="12" fill="${t}" ${outline}/>` +
    `<rect x="280" y="130" width="50" height="140" rx="12" fill="${t}" ${outline}/>` +
    `<rect x="45" y="155" width="30" height="90" rx="10" fill="${t}" ${outline}/>` +
    `<rect x="325" y="155" width="30" height="90" rx="10" fill="${t}" ${outline}/>`,
  tent: (t) =>
    `<path d="M200 80 L340 320 H60 z" fill="${t}" ${outline}/>` +
    `<path d="M200 170 L250 320 H150 z" ${shade(0.35)}/>`,
  box: (t) =>
    `<path d="M200 80 L320 140 L200 200 L80 140 z" fill="${t}" ${outline}/>` +
    `<path d="M80 140 L200 200 V330 L80 270 z" fill="${t}" ${outline}/>` +
    `<path d="M80 140 L200 200 V330 L80 270 z" ${shade(0.15)}/>` +
    `<path d="M320 140 L200 200 V330 L320 270 z" fill="${t}" ${outline}/>` +
    `<path d="M320 140 L200 200 V330 L320 270 z" ${shade(0.3)}/>`,
  cup: (t) =>
    `<ellipse cx="200" cy="320" rx="130" ry="22" ${shade(0.3)}/>` +
    `<path d="M260 170 q70 0 60 60 q-10 50 -70 50" fill="none" stroke="${t}" stroke-width="18"/>` +
    `<path d="M110 130 H290 L270 300 Q200 320 130 300 z" fill="${t}" ${outline}/>` +
    `<ellipse cx="200" cy="130" rx="90" ry="16" ${shade(0.3)}/>`,
};

export const MOTIF_NAMES = Object.keys(MOTIFS) as SeedImageMotif[];

export function motifMarkup(motif: SeedImageMotif, tint: string): string {
  return MOTIFS[motif](tint);
}
