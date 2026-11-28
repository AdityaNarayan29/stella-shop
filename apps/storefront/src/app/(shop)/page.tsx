import { Text } from '@hire-stella/ui';
import { routes } from '@stella-shop/contracts';
import Link from 'next/link';
import { listCategories } from '@/lib/data';

// Placeholder home page (E1): a heading and the top-level categories. E5 replaces it with the real home.
export default async function HomePage() {
  const categories = [...(await listCategories())].sort((a, b) => a.rank - b.rank);

  return (
    <div className="mx-auto w-full max-w-[var(--hs-content-max)] px-4 py-8 sm:px-6 lg:px-8">
      <Text as="h1" variant="h1" className="font-display">
        Stella Shop
      </Text>
      <nav aria-label="Shop by category" className="mt-6">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={routes.category(category.handle)}
                className="rounded-hs-card border-hs-border bg-hs-surface hover:bg-hs-surface-2 text-hs-text block border p-4 font-semibold"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
