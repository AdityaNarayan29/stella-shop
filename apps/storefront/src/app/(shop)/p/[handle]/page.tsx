import { Breadcrumbs, Text } from '@hire-stella/ui';
import type { ProductDetail } from '@stella-shop/contracts';
import { routes } from '@stella-shop/contracts';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ProductRow } from '@/components/catalog/ProductRow';
import { ProductPurchase } from '@/components/product/ProductPurchase';
import { ProductSpecs } from '@/components/product/ProductSpecs';
import { resolveInitialVariant } from '@/components/product/variant-selection';
import { getProduct, listRelatedProducts } from '@/lib/data';
import { env } from '@/lib/env';
import { productJsonLd, serializeJsonLd } from './json-ld';

/** Related products under the purchase panel (PRD F4: "up to 8 other products from the same leaf category"). */
const RELATED_LIMIT = 8;
/** Meta description length; longer text is cut at a word boundary. */
const DESCRIPTION_MAX = 160;

interface ProductPageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ variant?: string | string[] }>;
}

/** One backend read per request, shared by generateMetadata and the page. */
const loadProduct = cache((handle: string) => getProduct(handle));

const paragraphsOf = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

function metaDescription(product: ProductDetail): string {
  const text = product.subtitle ?? paragraphsOf(product.description)[0] ?? product.title;
  if (text.length <= DESCRIPTION_MAX) return text;
  const cut = text.slice(0, DESCRIPTION_MAX - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : cut.length)}…`;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { handle } = await params;
  const product = await loadProduct(handle);
  if (!product) notFound();

  const title = `${product.title} | Stella Shop`;
  const description = metaDescription(product);
  const canonical = routes.product(product.handle);
  const image = product.images[0];
  return {
    // Absolute: the root layout's '%s | Stella Shop' template would otherwise repeat the suffix.
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: image ? [{ url: image.url, alt: image.alt }] : undefined,
    },
  };
}

/** PRD F4: product detail with options, stock, Add to bag, description, specs and related products. */
export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const [{ handle }, query] = await Promise.all([params, searchParams]);
  const product = await loadProduct(handle);
  if (!product) notFound();

  const variantParam = Array.isArray(query.variant) ? query.variant[0] : query.variant;
  const variant = resolveInitialVariant(product, variantParam);
  const [related, requestHeaders] = await Promise.all([
    listRelatedProducts(product, RELATED_LIMIT),
    headers(),
  ]);
  const nonce = requestHeaders.get('x-nonce') ?? undefined;
  const crumbs = [
    ...product.breadcrumbs.map(({ label, href }) => ({ label, href })),
    { label: product.title },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[var(--hs-content-max)] flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        nonce={nonce}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD; serializeJsonLd escapes '<'.
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(productJsonLd(product, variant, env.STOREFRONT_URL)),
        }}
      />
      <Breadcrumbs items={crumbs} />
      <div className="flex flex-col gap-2">
        <Text as="h1" variant="h2" className="font-display">
          {product.title}
        </Text>
        {product.subtitle && (
          <Text as="p" className="text-hs-text-muted">
            {product.subtitle}
          </Text>
        )}
      </div>
      <ProductPurchase product={product} initialVariantId={variant.id} />
      <section aria-labelledby="product-details" className="flex max-w-3xl flex-col gap-4">
        <Text as="h2" variant="h3" id="product-details" className="font-display">
          About this product
        </Text>
        {paragraphsOf(product.description).map((paragraph) => (
          <Text key={paragraph} as="p">
            {paragraph}
          </Text>
        ))}
        <ProductSpecs specs={product.specs} />
      </section>
      <ProductRow
        title={product.category ? `More from ${product.category.name}` : 'You might also like'}
        products={related}
      />
    </div>
  );
}
