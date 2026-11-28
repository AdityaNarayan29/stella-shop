import type { CatalogSort } from '@stella-shop/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { forwardRef, type SelectHTMLAttributes, useId } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SORT_LABELS, SortSelect, type SortSelectOption } from '../SortSelect';

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }) }));

// Mirrors 1.0.0's Select: a Field label wired to a native <select> inside `hs-control`.
vi.mock('@hire-stella/ui', () => ({
  Select: forwardRef<
    HTMLSelectElement,
    SelectHTMLAttributes<HTMLSelectElement> & { label?: string; density?: string }
  >(function Select({ label, density = 'marketing', id, children, ...rest }, ref) {
    const generated = useId();
    const fieldId = id ?? generated;
    return (
      <div className="hs-field">
        {label && (
          <label className="hs-field__label" htmlFor={fieldId}>
            {label}
          </label>
        )}
        <span className={`hs-control hs-control--${density}`}>
          <select ref={ref} id={fieldId} className="hs-control__input" {...rest}>
            {children}
          </select>
        </span>
      </div>
    );
  }),
}));

const options: SortSelectOption[] = [
  { value: 'featured', label: SORT_LABELS.featured, href: '/c/electronics?brand=volt' },
  { value: 'newest', label: SORT_LABELS.newest, href: '/c/electronics?brand=volt&sort=newest' },
  { value: 'price_asc', label: SORT_LABELS.price_asc, href: '/c/electronics?brand=volt&sort=price_asc' },
  { value: 'price_desc', label: SORT_LABELS.price_desc, href: '/c/electronics?brand=volt&sort=price_desc' },
  { value: 'name_asc', label: SORT_LABELS.name_asc, href: '/c/electronics?brand=volt&sort=name_asc' },
];

const hiddenParams: [string, string][] = [
  ['brand', 'volt'],
  ['brand', 'halo'],
  ['in_stock', '1'],
];

function renderSort(value: CatalogSort = 'newest', params: [string, string][] = hiddenParams) {
  return render(<SortSelect value={value} options={options} hiddenParams={params} />);
}

describe('SortSelect', () => {
  beforeEach(() => {
    mocks.push.mockReset();
  });

  it('exports the five sort labels', () => {
    expect(SORT_LABELS).toEqual({
      featured: 'Featured',
      newest: 'Newest',
      price_asc: 'Price: low to high',
      price_desc: 'Price: high to low',
      name_asc: 'Name: A-Z',
    });
  });

  it('renders a Sort by select with 5 options and the current value selected', () => {
    renderSort('price_desc');

    const select = screen.getByRole('combobox', { name: 'Sort by' });
    const rendered = within(select).getAllByRole('option');
    expect(rendered.map((option) => option.textContent)).toEqual([
      'Featured',
      'Newest',
      'Price: low to high',
      'Price: high to low',
      'Name: A-Z',
    ]);
    expect(rendered.map((option) => option.getAttribute('value'))).toEqual([
      'featured',
      'newest',
      'price_asc',
      'price_desc',
      'name_asc',
    ]);
    expect(select).toHaveValue('price_desc');
    expect(screen.getByRole('option', { name: 'Price: high to low' })).toHaveProperty('selected', true);
  });

  it("pushes the chosen option's href without scrolling", () => {
    renderSort('newest');

    fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), { target: { value: 'price_asc' } });

    expect(mocks.push).toHaveBeenCalledTimes(1);
    expect(mocks.push).toHaveBeenCalledWith('/c/electronics?brand=volt&sort=price_asc', { scroll: false });
  });

  it('does not navigate when the selection does not match an option', () => {
    renderSort('newest');

    fireEvent.change(screen.getByRole('combobox', { name: 'Sort by' }), { target: { value: 'newest' } });

    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('works without JavaScript: a GET form with select name=sort, the hidden params and a submit control', () => {
    const { container } = renderSort('featured');

    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(form).toHaveAttribute('method', 'get');
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveAttribute('name', 'sort');

    const hidden = Array.from(form?.querySelectorAll('input[type="hidden"]') ?? []);
    expect(hidden.map((input) => [input.getAttribute('name'), input.getAttribute('value')])).toEqual(
      hiddenParams,
    );

    const submit = within(form as HTMLFormElement).getByRole('button', { name: 'Apply sort' });
    expect(submit).toHaveAttribute('type', 'submit');
    expect(submit).toHaveClass('sr-only');
  });

  it('renders no hidden inputs when there are no other params', () => {
    const { container } = renderSort('featured', []);

    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(0);
  });
});
