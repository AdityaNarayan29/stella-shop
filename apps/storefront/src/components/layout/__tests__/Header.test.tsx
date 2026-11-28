import { HEADER_TEST_IDS } from '@stella-shop/contracts';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { categoriesFixture, customerFixture } from '@/components/common/__fixtures__/shell';
import { Header } from '../Header';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

describe('Header', () => {
  it('links the logo and shop name home', () => {
    render(<Header categories={categoriesFixture} customer={null} itemCount={0} />);

    const home = screen.getByRole('link', { name: 'Stella Shop' });
    expect(home).toHaveAttribute('href', '/');
    expect(home.querySelector('img')).not.toBeNull();
  });

  it('composes the categories menu, search and both slots', () => {
    render(<Header categories={categoriesFixture} customer={customerFixture} itemCount={3} />);

    expect(screen.getByRole('button', { name: 'Categories' })).toBeInTheDocument();
    expect(screen.getByRole('searchbox').closest('form')).toHaveAttribute('action', '/search');
    expect(screen.getByRole('link', { name: 'Your account' })).toHaveAttribute('href', '/account');
    expect(screen.getByRole('link', { name: 'Bag, 3 items' })).toHaveAttribute('href', '/cart');
    expect(screen.getByTestId(HEADER_TEST_IDS.bagCount)).toHaveTextContent('3');
  });

  it('never renders a button inside a link', () => {
    const { container } = render(<Header categories={categoriesFixture} customer={null} itemCount={5} />);
    expect(container.querySelector('a button, button a')).toBeNull();
  });

  it('uses logical spacing utilities only', () => {
    const { container } = render(<Header categories={categoriesFixture} customer={null} itemCount={1} />);
    const classes = Array.from(container.querySelectorAll('[class]')).flatMap((el) =>
      (el.getAttribute('class') ?? '').split(/\s+/),
    );
    expect(classes.filter((c) => /^-?(ml|mr|pl|pr|left|right)-/.test(c) || c === 'text-left')).toEqual([]);
  });
});
