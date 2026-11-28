import { routes } from '@stella-shop/contracts';
import { render, screen, within } from '@testing-library/react';
import type { ImgHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  featuredCards,
  newArrivalCards,
  SEED_CATEGORY_ORDER,
  saleCards,
  unsortedCategories,
} from '@/components/catalog/__fixtures__/home';
import HomePage, { metadata } from './page';

const mocks = vi.hoisted(() => ({
  listCategories: vi.fn(),
  listCollectionProducts: vi.fn(),
  listSaleProducts: vi.fn(),
}));

vi.mock('@/lib/data', () => mocks);

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

vi.mock('next/image', () => ({
  default: ({
    src,
    alt,
    fill: _fill,
    unoptimized,
    preload: _preload,
    ...rest
  }: ImgHTMLAttributes<HTMLImageElement> & {
    src: string;
    unoptimized?: boolean;
    preload?: boolean;
    fill?: boolean;
  }) => (
    // biome-ignore lint/performance/noImgElement: test stand-in for next/image.
    <img src={src} alt={alt} data-unoptimized={String(Boolean(unoptimized))} {...rest} />
  ),
}));

async function renderPage() {
  render(await HomePage());
}

describe('/ home page', () => {
  beforeEach(() => {
    mocks.listCategories.mockReset().mockResolvedValue(unsortedCategories);
    mocks.listCollectionProducts
      .mockReset()
      .mockImplementation(async (handle: string) =>
        handle === 'featured' ? featuredCards : newArrivalCards,
      );
    mocks.listSaleProducts.mockReset().mockResolvedValue(saleCards);
  });

  it('renders 8 category tiles in rank order linking to /c/<handle>, even from an unsorted list', async () => {
    await renderPage();

    const nav = screen.getByRole('navigation', { name: 'Shop by category' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(8);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      SEED_CATEGORY_ORDER.map(({ handle }) => `/c/${handle}`),
    );
    expect(links.map((link) => link.textContent)).toEqual(SEED_CATEGORY_ORDER.map(({ name }) => name));
    expect(within(nav).getByRole('list')).toHaveClass('grid-cols-2');
  });

  it('has exactly one H1, in the hero', async () => {
    await renderPage();

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.closest('section')).toContainElement(
      screen.getByRole('link', { name: 'Shop the featured range' }),
    );
  });

  it('links the hero primary action to the Featured collection as a styled link, not a button', async () => {
    await renderPage();

    const cta = screen.getByRole('link', { name: 'Shop the featured range' });
    expect(cta).toHaveAttribute('href', '/search?collection=featured');
    expect(cta).toHaveAttribute('href', routes.collection('featured'));
    expect(cta).toHaveClass('hs-btn', 'hs-btn--primary');
    expect(cta.querySelector('button')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('renders the Featured, New arrivals and On sale rows with View all links', async () => {
    await renderPage();

    const expected = [
      ['Featured', '/search?collection=featured', featuredCards.length],
      ['New arrivals', '/search?collection=new-arrivals', newArrivalCards.length],
      ['On sale', '/search?on_sale=1', saleCards.length],
    ] as const;
    for (const [title, href, count] of expected) {
      const region = screen.getByRole('region', { name: title });
      expect(within(region).getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
      expect(within(region).getByRole('link', { name: `View all ${title}` })).toHaveAttribute('href', href);
      expect(within(region).getAllByRole('listitem')).toHaveLength(count);
    }
    const order = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(order).toEqual(['Shop by category', 'Featured', 'New arrivals', 'On sale']);
  });

  it('reads every row with a limit of 8', async () => {
    await renderPage();

    expect(mocks.listCategories).toHaveBeenCalledTimes(1);
    expect(mocks.listCollectionProducts).toHaveBeenCalledTimes(2);
    expect(mocks.listCollectionProducts).toHaveBeenCalledWith('featured', 8);
    expect(mocks.listCollectionProducts).toHaveBeenCalledWith('new-arrivals', 8);
    expect(mocks.listSaleProducts).toHaveBeenCalledTimes(1);
    expect(mocks.listSaleProducts).toHaveBeenCalledWith(8);
  });

  it('starts all reads before awaiting any of them', async () => {
    const started: string[] = [];
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    mocks.listCategories.mockImplementation(async () => {
      started.push('categories');
      await gate;
      return unsortedCategories;
    });
    mocks.listCollectionProducts.mockImplementation(async (handle: string) => {
      started.push(handle);
      return handle === 'featured' ? featuredCards : newArrivalCards;
    });
    mocks.listSaleProducts.mockImplementation(async () => {
      started.push('sale');
      return saleCards;
    });

    const pending = HomePage();
    expect(started).toEqual(['categories', 'featured', 'new-arrivals', 'sale']);
    release();
    render(await pending);
  });

  it('does not render an empty row', async () => {
    mocks.listSaleProducts.mockResolvedValue([]);
    await renderPage();

    expect(screen.queryByRole('region', { name: 'On sale' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'View all On sale' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Featured' })).toBeInTheDocument();
  });

  it('uses the first Featured thumbnail as a decorative hero image', async () => {
    await renderPage();

    const hero = screen.getByRole('heading', { level: 1 }).closest('section') as HTMLElement;
    const image = hero.querySelector('img');
    expect(image).toHaveAttribute('src', featuredCards[0]?.thumbnail);
    expect(image).toHaveAttribute('alt', '');
  });

  it('sets the title and a canonical URL of /', () => {
    expect(metadata.title).toBe('Home');
    expect(metadata.alternates?.canonical).toBe('/');
  });
});
