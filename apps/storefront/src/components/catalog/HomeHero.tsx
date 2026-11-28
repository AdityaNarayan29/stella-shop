import { Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import Image from 'next/image';
import Link from 'next/link';

export const HOME_HERO_CTA = 'Shop the featured range';

export interface HomeHeroProps {
  /** Decorative image, e.g. the first Featured card's thumbnail. Omitted or null → text only. */
  imageSrc?: string | null;
}

/**
 * Home hero (PRD F1): the page's only H1, a short subline and the view's single primary action, a link to the
 * Featured collection styled as the HireStella primary button (navigation is a link, never a button in a link).
 */
export function HomeHero({ imageSrc = null }: HomeHeroProps) {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="rounded-hs-card border-hs-border bg-hs-surface grid items-center gap-6 border p-6 sm:p-8 md:grid-cols-2 lg:gap-12 lg:p-12"
    >
      <div className="flex min-w-0 flex-col items-start gap-4">
        <Text as="h1" variant="displayL" id="home-hero-title" className="font-display">
          Everyday essentials, picked with care
        </Text>
        <Text variant="bodyL" tone="muted" measure>
          Phones, kitchenware, fragrance, fashion and pantry staples in one place, with clear prices and
          delivery across the UAE.
        </Text>
        <Link href={routes.collection('featured')} className="hs-btn hs-btn--primary hs-btn--product mt-2">
          {HOME_HERO_CTA}
        </Link>
      </div>
      {imageSrc !== null && (
        <div className="rounded-hs-card bg-hs-surface-2 relative hidden aspect-[4/3] overflow-hidden md:block">
          <Image
            src={imageSrc}
            alt=""
            fill
            sizes="(min-width:768px) 50vw, 1px"
            unoptimized={imageSrc.toLowerCase().endsWith('.svg')}
            className="object-contain p-6"
          />
        </div>
      )}
    </section>
  );
}
