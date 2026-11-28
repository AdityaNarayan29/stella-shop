import type { ProductDetail } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { HTMLAttributes, ImgHTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { multiVariantCard, saleSingleVariantCard } from '@/components/catalog/__fixtures__/cards';
import {
  aurora,
  haloBudsPro,
  variantTitled,
  zephyrDeskFan,
} from '@/components/product/__fixtures__/product-detail';
import ProductLoading from './loading';
import ProductPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({
  getProduct: vi.fn(),
  listRelatedProducts: vi.fn(),
  headers: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error('NEXT_HTTP_ERROR_FALLBACK;404');
  }),
}));

vi.mock('@/lib/data', () => ({
  getProduct: mocks.getProduct,
  listRelatedProducts: mocks.listRelatedProducts,
}));
vi.mock('@/lib/data/cart-actions', () => ({ addToCart: vi.fn() }));
vi.mock('@/components/cart/mini-bag-store', () => ({ openMiniBag: vi.fn() }));
vi.mock('@/lib/env', () => ({ env: { STOREFRONT_URL: 'https://shop.test' } }));
vi.mock('next/headers', () => ({ headers: mocks.headers }));
vi.mock('next/navigation', () => ({
  notFound: mocks.notFound,
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('@hire-stella/ui', async () => {
  const common = await import('@/components/common/__fixtures__/hire-stella-ui');
  const product = await import('@/components/product/__fixtures__/hire-stella-ui-product');
  const account = await import('@/components/account/__fixtures__/hire-stella-ui-account');
  return {
    ...common,
    ...product,
    Alert: account.Alert,
    Button: account.Button,
    Loader: account.Loader,
    Breadcrumbs: ({ items }: { items: Array<{ label: ReactNode; href?: string }> }) => (
      <nav aria-label="Breadcrumb" className="hs-breadcrumbs">
        <ol>
          {items.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: mirrors the library's own keys.
            <li key={index}>
              {item.href ? (
                <a href={item.href}>{item.label}</a>
              ) : (
                <span aria-current="page">{item.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    ),
    Skeleton: ({
      width: _width,
      height: _height,
      radius: _radius,
      className,
      ...rest
    }: HTMLAttributes<HTMLSpanElement> & { width?: unknown; height?: unknown; radius?: unknown }) => (
      <span className={`hs-skeleton ${className ?? ''}`} {...rest} />
    ),
  };
});
vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized: _unoptimized,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & { src: string; fill?: boolean; unoptimized?: boolean }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} {...rest} />
  ),
}));

const NONCE = 'nonce-abc123';

function props(handle: string, variant?: string | string[]) {
  return {
    params: Promise.resolve({ handle }),
    searchParams: Promise.resolve(variant === undefined ? {} : { variant }),
  };
}

function catalogOf(...products: ProductDetail[]) {
  return async (handle: string) => products.find((product) => product.handle === handle) ?? null;
}

async function renderPage(handle: string, variant?: string | string[]) {
  const { container } = render(await ProductPage(props(handle, variant)));
  return container;
}

function jsonLdScript(container: HTMLElement) {
  const scripts = container.querySelectorAll('script[type="application/ld+json"]');
  expect(scripts).toHaveLength(1);
  return scripts[0] as HTMLScriptElement;
}

describe('/p/[handle] product page', () => {
  beforeEach(() => {
    mocks.getProduct.mockReset().mockImplementation(catalogOf(aurora, haloBudsPro, zephyrDeskFan));
    mocks.listRelatedProducts.mockReset().mockResolvedValue([saleSingleVariantCard, multiVariantCard]);
    mocks.headers.mockReset().mockResolvedValue(new Headers({ 'x-nonce': NONCE }));
    mocks.notFound.mockClear();
  });

  it('calls notFound() for an unknown handle and reads nothing else', async () => {
    await expect(ProductPage(props('no-such-product'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mocks.getProduct).toHaveBeenCalledWith('no-such-product');
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
    expect(mocks.listRelatedProducts).not.toHaveBeenCalled();
  });

  it('has exactly one H1, the product title', async () => {
    await renderPage('aurora-x5-smartphone');

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Aurora X5 Smartphone');
  });

  it('renders breadcrumbs from the product ending with the product title', async () => {
    await renderPage('aurora-x5-smartphone');

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const items = within(nav).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Home',
      'Mobiles & tablets',
      'Smartphones',
      'Aurora X5 Smartphone',
    ]);
    expect(
      within(nav)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/c/mobiles-tablets', '/c/smartphones']);
    expect(items.at(-1)?.querySelector('a')).toBeNull();
  });

  it('shows the default variant and one primary Add to bag without ?variant=', async () => {
    mocks.listRelatedProducts.mockResolvedValue([]);
    await renderPage('aurora-x5-smartphone');

    expect(screen.getByRole('radio', { name: '128 GB' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('AED 1,899.00')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to bag' })).toBeEnabled();
    expect(document.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
  });

  it('preselects the variant from ?variant=<valid id>', async () => {
    const midnight256 = variantTitled(aurora, '256 GB / Midnight');
    mocks.listRelatedProducts.mockResolvedValue([]);
    await renderPage('aurora-x5-smartphone', midnight256.id);

    expect(screen.getByRole('radio', { name: '256 GB' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'Midnight' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText('AED 2,199.00')).toBeInTheDocument();
  });

  it('falls back to the default variant for an unknown ?variant=', async () => {
    await renderPage('aurora-x5-smartphone', 'variant_nope');

    expect(screen.getByRole('radio', { name: '128 GB' })).toHaveAttribute('aria-checked', 'true');
  });

  it('renders JSON-LD with the nonce from x-nonce and the selected variant price and availability', async () => {
    const sand256 = variantTitled(aurora, '256 GB / Sand');
    const container = await renderPage('aurora-x5-smartphone', sand256.id);

    const script = jsonLdScript(container);
    expect(script.getAttribute('nonce')).toBe(NONCE);
    const data = JSON.parse(script.textContent ?? '');
    expect(data['@type']).toBe('Product');
    expect(data.name).toBe('Aurora X5 Smartphone');
    expect(data.offers).toMatchObject({
      '@type': 'Offer',
      priceCurrency: 'AED',
      price: 2199,
      availability: 'https://schema.org/OutOfStock',
      url: `https://shop.test/p/aurora-x5-smartphone?variant=${sand256.id}`,
    });
  });

  it('prices halo-buds-pro JSON-LD at the sale price, in stock', async () => {
    const container = await renderPage('halo-buds-pro');

    const data = JSON.parse(jsonLdScript(container).textContent ?? '');
    expect(data.offers.price).toBe(279.2);
    expect(data.offers.availability).toBe('https://schema.org/InStock');
  });

  it('omits the nonce attribute when there is no x-nonce header', async () => {
    mocks.headers.mockResolvedValue(new Headers());
    const container = await renderPage('halo-buds-pro');

    expect(jsonLdScript(container).hasAttribute('nonce')).toBe(false);
  });

  it('escapes < in the JSON-LD', async () => {
    mocks.getProduct.mockResolvedValue({ ...haloBudsPro, description: '</script><b>x</b>' });
    const container = await renderPage('halo-buds-pro');

    const script = jsonLdScript(container);
    expect(script.innerHTML).not.toContain('<');
    expect(JSON.parse(script.textContent ?? '').description).toBe('</script><b>x</b>');
  });

  it('renders the description paragraphs and the specs', async () => {
    await renderPage('aurora-x5-smartphone');

    expect(screen.getByText('A bright display and a long-lasting battery.')).toBeInTheDocument();
    expect(screen.getByText('Two storage sizes, two finishes.')).toBeInTheDocument();
    expect(screen.getByText('Display')).toBeInTheDocument();
    expect(screen.getByText('6.4-inch OLED')).toBeInTheDocument();
  });

  it('shows the subtitle when there is one', async () => {
    mocks.getProduct.mockResolvedValue({ ...aurora, subtitle: 'Bright, light and fast' });
    await renderPage('aurora-x5-smartphone');

    expect(screen.getByText('Bright, light and fast')).toBeInTheDocument();
  });

  it('reads related products with a limit of 8 and shows them under More from <category>', async () => {
    await renderPage('aurora-x5-smartphone');

    expect(mocks.listRelatedProducts).toHaveBeenCalledTimes(1);
    expect(mocks.listRelatedProducts).toHaveBeenCalledWith(aurora, 8);
    const region = screen.getByRole('region', { name: 'More from Smartphones' });
    expect(within(region).getAllByRole('listitem')).toHaveLength(2);
  });

  it('hides the related row when there are no related products', async () => {
    mocks.listRelatedProducts.mockResolvedValue([]);
    await renderPage('aurora-x5-smartphone');

    expect(screen.queryByRole('region', { name: 'More from Smartphones' })).not.toBeInTheDocument();
  });

  it('has no enabled Add to bag for zephyr-desk-fan', async () => {
    await renderPage('zephyr-desk-fan');

    expect(screen.queryByRole('button', { name: 'Add to bag' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Out of stock' })).toBeDisabled();
  });
});

describe('/p/[handle] generateMetadata', () => {
  beforeEach(() => {
    mocks.getProduct.mockReset().mockImplementation(catalogOf(aurora, haloBudsPro));
    mocks.notFound.mockClear();
  });

  it('sets the title, canonical URL, description and Open Graph image', async () => {
    const metadata = await generateMetadata(props('aurora-x5-smartphone'));

    expect(metadata.title).toEqual({ absolute: 'Aurora X5 Smartphone | Stella Shop' });
    expect(metadata.alternates?.canonical).toBe('/p/aurora-x5-smartphone');
    expect(metadata.description).toBe('A bright display and a long-lasting battery.');
    expect(metadata.openGraph).toMatchObject({
      title: 'Aurora X5 Smartphone | Stella Shop',
      url: '/p/aurora-x5-smartphone',
      images: [{ url: aurora.images[0]?.url, alt: aurora.images[0]?.alt }],
    });
  });

  it('keeps the canonical URL free of ?variant=', async () => {
    const metadata = await generateMetadata(props('aurora-x5-smartphone', 'variant_aurora_256_midnight'));
    expect(metadata.alternates?.canonical).toBe('/p/aurora-x5-smartphone');
  });

  it('prefers the subtitle for the description', async () => {
    mocks.getProduct.mockResolvedValue({ ...haloBudsPro, subtitle: 'Quiet anywhere' });
    const metadata = await generateMetadata(props('halo-buds-pro'));
    expect(metadata.description).toBe('Quiet anywhere');
  });

  it('calls notFound() for an unknown handle', async () => {
    await expect(generateMetadata(props('no-such-product'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });
});

describe('/p/[handle] loading', () => {
  it('renders a busy placeholder shaped like the gallery and the purchase panel', () => {
    const { container } = render(<ProductLoading />);

    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading product');
    expect(
      within(screen.getByTestId('gallery-skeleton')).getAllByText('', { selector: '.hs-skeleton' }),
    ).toHaveLength(4);
    expect(
      within(screen.getByTestId('purchase-skeleton')).getAllByText('', { selector: '.hs-skeleton' }).length,
    ).toBeGreaterThan(5);
  });
});
