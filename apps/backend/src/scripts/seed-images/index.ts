import { SEED_COMMERCE } from '../../lib/contracts-runtime';
import type { SeedImageMotif, SeedPalette, SeedProduct } from '../seed-data/types';
import { hash32, sha256Hex, stableStringify, unit } from './hash';
import { motifMarkup } from './motifs';

export { MOTIF_NAMES } from './motifs';

/** Part of every image_version; bump SEED_COMMERCE.image_generator_version when the output changes. */
export const GENERATOR_VERSION: number = SEED_COMMERCE.image_generator_version;

export const PRODUCT_IMAGE_SIZE = { width: 800, height: 800 } as const;
export const CATEGORY_IMAGE_SIZE = { width: 1200, height: 600 } as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** Named colour option values → swatch. Unknown names get a stable colour derived from the name. */
const COLOUR_HEX: Record<string, string> = {
  Midnight: '#1c2541',
  Sand: '#d8c3a5',
  White: '#f4f1ea',
  Olive: '#6b7445',
  'Sea Blue': '#2e86ab',
  Charcoal: '#36454f',
  Black: '#151515',
};

export function colourHex(name: string): string {
  const known = COLOUR_HEX[name];
  if (known) {
    return known;
  }
  const h = hash32(`colour:${name}`);
  const channel = (shift: number) => (60 + ((h >>> shift) % 160)).toString(16).padStart(2, '0');
  return `#${channel(0)}${channel(8)}${channel(16)}`;
}

/** Tint per image: image n shows the n-th Colour value (cycling), or the palette accent without a Colour option. */
export function productImageTints(
  product: Pick<SeedProduct, 'options' | 'image_count'>,
  palette: SeedPalette,
): string[] {
  const colours = product.options.find((o) => o.title === 'Colour')?.values ?? [];
  return Array.from({ length: product.image_count }, (_, n) => {
    const name = colours[n % Math.max(colours.length, 1)];
    return name === undefined ? palette.accent : colourHex(name);
  });
}

function assertHex(value: string, label: string): void {
  if (!HEX.test(value)) {
    throw new Error(`${label} must be a #rrggbb colour, got "${value}"`);
  }
}

function assertPalette(palette: SeedPalette): void {
  assertHex(palette.from, 'palette.from');
  assertHex(palette.to, 'palette.to');
  assertHex(palette.accent, 'palette.accent');
}

const fixed = (n: number) => n.toFixed(2);

/** Gradient angle (0–359.9°, 0.1° steps) from a stable hash of the handle. */
export function gradientAngle(handle: string): number {
  return (hash32(`angle:${handle}`) % 3600) / 10;
}

function gradient(handle: string, palette: SeedPalette): { id: string; defs: string } {
  const angle = (gradientAngle(handle) * Math.PI) / 180;
  const dx = Math.cos(angle) / 2;
  const dy = Math.sin(angle) / 2;
  const id = `g${hash32(`id:${handle}`).toString(16)}`;
  const defs =
    `<linearGradient id="${id}" x1="${(0.5 - dx).toFixed(4)}" y1="${(0.5 - dy).toFixed(4)}" ` +
    `x2="${(0.5 + dx).toFixed(4)}" y2="${(0.5 + dy).toFixed(4)}">` +
    `<stop offset="0" stop-color="${palette.from}"/><stop offset="1" stop-color="${palette.to}"/></linearGradient>`;
  return { id, defs };
}

function svgDocument(width: number, height: number, defs: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" ` +
    `viewBox="0 0 ${width} ${height}" role="img"><defs>${defs}</defs>${body}</svg>`
  );
}

/** Motif placed with its 400×400 box centred on (cx, cy), rotated and scaled about its centre. */
function placedMotif(
  motif: SeedImageMotif,
  tint: string,
  cx: number,
  cy: number,
  rotate: number,
  scale: number,
) {
  return (
    `<g transform="translate(${fixed(cx)} ${fixed(cy)}) rotate(${fixed(rotate)}) scale(${fixed(scale)}) ` +
    `translate(-200 -200)">${motifMarkup(motif, tint)}</g>`
  );
}

export interface ProductSvgInput {
  handle: string;
  categoryPalette: SeedPalette;
  motif: SeedImageMotif;
  /** #rrggbb: the n-th colour option or the palette accent (see productImageTints). */
  tint: string;
  /** 0-based image index; image 0 is the plain view, 1–3 vary scale, rotation and crop. */
  index: number;
}

/** 800×800 product image: category gradient, a soft halo and the leaf motif. No text, role="img". */
export function productSvg({ handle, categoryPalette, motif, tint, index }: ProductSvgInput): string {
  assertPalette(categoryPalette);
  assertHex(tint, 'tint');
  const { width, height } = PRODUCT_IMAGE_SIZE;
  const { id, defs } = gradient(handle, categoryPalette);
  const seed = `${handle}:${index}`;
  const plain = index === 0;
  const scale = plain ? 1.25 : 1.4 + unit(`scale:${seed}`) * 0.6;
  const rotate = plain ? 0 : -20 + unit(`rotate:${seed}`) * 40;
  const cx = plain ? 400 : 400 + (unit(`x:${seed}`) - 0.5) * 240;
  const cy = plain ? 400 : 400 + (unit(`y:${seed}`) - 0.5) * 240;
  const haloX = 200 + unit(`hx:${seed}`) * 400;
  const haloY = 200 + unit(`hy:${seed}`) * 400;
  const body =
    `<rect width="${width}" height="${height}" fill="url(#${id})"/>` +
    `<circle cx="${fixed(haloX)}" cy="${fixed(haloY)}" r="300" fill="#ffffff" fill-opacity="0.12"/>` +
    placedMotif(motif, tint, cx, cy, rotate, scale);
  return svgDocument(width, height, defs, body);
}

export interface CategorySvgInput {
  handle: string;
  palette: SeedPalette;
  /** Motifs to show: a leaf's own motif, or a top-level category's children's motifs (up to 3). */
  motifs: readonly SeedImageMotif[];
}

/** 1200×600 category tile: gradient with the motifs in a row, tinted by the accent. No text, role="img". */
export function categorySvg({ handle, palette, motifs }: CategorySvgInput): string {
  assertPalette(palette);
  if (motifs.length === 0) {
    throw new Error(`categorySvg("${handle}") needs at least one motif`);
  }
  const { width, height } = CATEGORY_IMAGE_SIZE;
  const { id, defs } = gradient(handle, palette);
  const shown = motifs.slice(0, 3);
  const step = width / (shown.length + 1);
  const scale = shown.length === 1 ? 1.1 : 0.85;
  const body =
    `<rect width="${width}" height="${height}" fill="url(#${id})"/>` +
    shown
      .map((motif, i) => placedMotif(motif, palette.accent, step * (i + 1), height / 2, (i - 1) * 6, scale))
      .join('');
  return svgDocument(width, height, defs, body);
}

/** metadata.image_version: hash of GENERATOR_VERSION plus every generator input. */
export function imageVersion(inputs: unknown, generatorVersion: number = GENERATOR_VERSION): string {
  return sha256Hex(stableStringify({ generator: generatorVersion, inputs })).slice(0, 16);
}
