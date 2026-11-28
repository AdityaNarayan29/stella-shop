'use client';

import type { ProductImage } from '@stella-shop/contracts';
import Image from 'next/image';
import { useState } from 'react';

export interface ProductGalleryProps {
  images: ProductImage[];
  /** Image to show; the page moves it when the selected colour changes. */
  activeIndex: number;
}

const MAIN_SIZES = '(min-width:1024px) 50vw, 100vw';
const THUMB_SIZES = '64px';

const isSvg = (url: string) => url.toLowerCase().split('?')[0]?.endsWith('.svg') ?? false;
const clampIndex = (index: number, count: number) => Math.min(Math.max(index, 0), Math.max(count - 1, 0));

/** Main product image plus thumbnail buttons. Follows `activeIndex` whenever it changes. */
export function ProductGallery({ images, activeIndex }: ProductGalleryProps) {
  const [current, setCurrent] = useState(activeIndex);
  const [followed, setFollowed] = useState(activeIndex);
  if (followed !== activeIndex) {
    setFollowed(activeIndex);
    setCurrent(activeIndex);
  }

  const index = clampIndex(current, images.length);
  const main = images[index];
  if (!main) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-hs-card bg-hs-surface-2 relative aspect-square overflow-hidden">
        <Image
          key={main.id}
          src={main.url}
          alt={main.alt}
          fill
          sizes={MAIN_SIZES}
          unoptimized={isSvg(main.url)}
          className="object-contain"
        />
      </div>
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                aria-label={`Show image ${i + 1} of ${images.length}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => setCurrent(i)}
                className={`rounded-hs-card bg-hs-surface-2 focus-visible:outline-hs-signal relative block size-16 overflow-hidden border focus-visible:outline-2 ${
                  i === index ? 'border-hs-border-selected' : 'border-hs-border'
                }`}
              >
                <Image
                  src={image.url}
                  alt=""
                  fill
                  sizes={THUMB_SIZES}
                  unoptimized={isSvg(image.url)}
                  className="object-contain"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
