import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { categoriesFixture, TOP_LEVEL_IN_RANK_ORDER } from '@/components/common/__fixtures__/shell';
import { FOOTER_LEGAL, Footer } from '../Footer';

vi.mock('../ThemeToggle', () => ({
  ThemeToggle: ({ theme }: { theme: string }) => (
    <button type="button" aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} />
  ),
}));
// The real package cannot load in Node (it imports .png files); Footer mirrors 1.0.0's markup.
vi.mock('@hire-stella/ui', async () => {
  const shell = await import('@/components/common/__fixtures__/hire-stella-ui');
  return {
    ...shell,
    Footer: ({
      logo,
      tagline,
      columns,
      legal,
    }: {
      logo: React.ReactNode;
      tagline?: React.ReactNode;
      columns: Array<{ title: string; links: Array<{ label: string; href: string }> }>;
      legal?: React.ReactNode;
    }) => (
      <footer className="hs-footer">
        <div className="hs-footer__top">
          <div className="hs-footer__brand">
            {logo}
            <p>{tagline ?? 'Capacity, coordinated.'}</p>
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title} className="hs-footer__col">
              <span className="hs-eyebrow">{column.title}</span>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="hs-footer__legal">{legal ?? '© HireStella · www.hirestella.ai'}</div>
      </footer>
    ),
  };
});

describe('Footer', () => {
  it('has a Shop column linking every top-level category in rank order', () => {
    render(<Footer categories={categoriesFixture} theme="light" />);

    const shop = screen.getByRole('navigation', { name: 'Shop' });
    const hrefs = within(shop)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));
    expect(hrefs).toEqual(TOP_LEVEL_IN_RANK_ORDER.map((handle) => `/c/${handle}`));
  });

  it('has an Account column with Sign in and Orders', () => {
    render(<Footer categories={categoriesFixture} theme="light" />);

    const account = screen.getByRole('navigation', { name: 'Account' });
    expect(within(account).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/account/login');
    expect(within(account).getByRole('link', { name: 'Orders' })).toHaveAttribute('href', '/account/orders');
  });

  it('has no Help column and only the two columns', () => {
    render(<Footer categories={categoriesFixture} theme="light" />);

    expect(screen.queryByRole('navigation', { name: /help/i })).toBeNull();
    expect(screen.queryByText(/help/i)).toBeNull();
    expect(screen.getAllByRole('navigation').map((nav) => nav.getAttribute('aria-label'))).toEqual([
      'Shop',
      'Account',
    ]);
  });

  it('shows the legal line, own tagline and the theme toggle', () => {
    render(<Footer categories={categoriesFixture} theme="dark" />);

    expect(screen.getByText(FOOTER_LEGAL)).toHaveTextContent(
      '© 2026 Stella Shop. Demo store with original mock data.',
    );
    expect(screen.queryByText(/hirestella|capacity, coordinated/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });
});
