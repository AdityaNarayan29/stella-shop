import { routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import { CategoryTiles } from '@/components/catalog/CategoryTiles';
import { HomeHero } from '@/components/catalog/HomeHero';
import { ProductRow } from '@/components/catalog/ProductRow';
import { listCategories, listCollectionProducts, listSaleProducts } from '@/lib/data';

/** Cards per home row (PRD F1: "up to 8"). */
const HOME_ROW_LIMIT = 8;

export const metadata: Metadata = {
  title: 'Home',
  alternates: { canonical: routes.home() },
};

/** Home (PRD F1): hero, category tiles, then the Featured, New arrivals and On sale rows. */
export default async function HomePage() {
  const [categories, featured, newArrivals, onSale] = await Promise.all([
    listCategories(),
    listCollectionProducts('featured', HOME_ROW_LIMIT),
    listCollectionProducts('new-arrivals', HOME_ROW_LIMIT),
    listSaleProducts(HOME_ROW_LIMIT),
  ]);

  // The card brand Eyebrow's muted tone (--hs-text-subtle) is below AA contrast; lift it to --hs-text-muted here
  // (important: the HireStella stylesheet is unlayered, so a plain utility would lose).
  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-12 px-4 py-8 sm:px-6 lg:px-8 [&_.hs-eyebrow--muted]:text-hs-text-muted!">
      <HomeHero imageSrc={featured[0]?.thumbnail ?? null} />
      <CategoryTiles categories={categories} />
      <ProductRow title="Featured" viewAllHref={routes.collection('featured')} products={featured} />
      <ProductRow
        title="New arrivals"
        viewAllHref={routes.collection('new-arrivals')}
        products={newArrivals}
      />
      <ProductRow title="On sale" viewAllHref={routes.onSale()} products={onSale} />
    </div>
  );
}
