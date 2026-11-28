import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginLoading from './loading';
import LoginPage, { generateMetadata } from './page';

const mocks = vi.hoisted(() => ({ redirectIfSignedIn: vi.fn() }));

vi.mock('@/lib/auth/guards', () => ({ redirectIfSignedIn: mocks.redirectIfSignedIn }));
vi.mock('@/lib/data/customer-actions', () => ({ login: vi.fn() }));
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
  render(await LoginPage({ searchParams: Promise.resolve(searchParams) }));
}

describe('/account/login', () => {
  beforeEach(() => {
    mocks.redirectIfSignedIn.mockReset().mockResolvedValue(undefined);
  });

  it('renders one h1 "Sign in", one primary button and a Create account link', async () => {
    await renderPage();
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Sign in');
    expect(document.querySelectorAll('.hs-btn--primary')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/account/register');
  });

  it('keeps a safe next in the Create account link', async () => {
    await renderPage({ next: '/checkout' });
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      '/account/register?next=%2Fcheckout',
    );
  });

  it.each(['https://evil.test', '//evil.test', '/\\evil.test'])(
    'ignores the unsafe next %s',
    async (next) => {
      await renderPage({ next });
      expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
        'href',
        '/account/register',
      );
    },
  );

  it('redirects a signed-in customer before rendering', async () => {
    mocks.redirectIfSignedIn.mockRejectedValue(new RedirectError('/account'));
    await expect(LoginPage({ searchParams: Promise.resolve({}) })).rejects.toMatchObject({
      location: '/account',
    });
    expect(mocks.redirectIfSignedIn).toHaveBeenCalledOnce();
  });

  it('sets the title and noindex, nofollow', async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe('Sign in');
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('loading renders field skeletons', () => {
    render(<LoginLoading />);
    expect(screen.getAllByTestId('auth-field-skeleton')).toHaveLength(2);
  });
});
