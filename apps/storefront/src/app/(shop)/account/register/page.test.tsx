import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import RegisterLoading from './loading';
import RegisterPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({ redirectIfSignedIn: vi.fn() }));

vi.mock('@/lib/auth/guards', () => ({ redirectIfSignedIn: mocks.redirectIfSignedIn }));
vi.mock('@/lib/data/customer-actions', () => ({ register: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@hire-stella/ui', async () => ({
  ...(await import('@/components/account/__fixtures__/hire-stella-ui-account')),
  Skeleton: () => <span className="hs-skeleton" aria-hidden />,
}));

class RedirectError extends Error {
  constructor(readonly location: string) {
    super('NEXT_REDIRECT');
  }
}

async function renderPage(searchParams: Record<string, string | string[] | undefined> = {}) {
  render(await RegisterPage({ searchParams: Promise.resolve(searchParams) }));
}

describe('/account/register', () => {
  beforeEach(() => {
    mocks.redirectIfSignedIn.mockReset().mockResolvedValue(undefined);
  });

  it('renders one h1 "Create your account", one primary button and a Sign in link', async () => {
    await renderPage();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Create your account');
    expect(document.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/account/login');
  });

  it('keeps a safe next in the Sign in link', async () => {
    await renderPage({ next: '/account/orders' });
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/account/login?next=%2Faccount%2Forders',
    );
  });

  it.each(['https://evil.test', '//evil.test'])('ignores the unsafe next %s', async (next) => {
    await renderPage({ next });
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/account/login');
  });

  it('redirects a signed-in customer before rendering', async () => {
    mocks.redirectIfSignedIn.mockRejectedValue(new RedirectError('/account'));
    await expect(RegisterPage({ searchParams: Promise.resolve({}) })).rejects.toMatchObject({
      location: '/account',
    });
    expect(mocks.redirectIfSignedIn).toHaveBeenCalledOnce();
  });

  it('sets the title and noindex, nofollow', async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe('Create account');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('loading renders field skeletons', () => {
    render(<RegisterLoading />);
    expect(screen.getAllByTestId('auth-field-skeleton')).toHaveLength(5);
  });
});
