import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { aurora } from '../__fixtures__/product-detail';
import { ProductSpecs } from '../ProductSpecs';

vi.mock('@hire-stella/ui', () => import('@/components/product/__fixtures__/hire-stella-ui-product'));

describe('ProductSpecs', () => {
  it('renders each spec as a term and its detail', () => {
    render(<ProductSpecs specs={aurora.specs} />);

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Display',
      'Battery',
      'Weight',
    ]);
    expect(screen.getAllByRole('definition').map((detail) => detail.textContent)).toEqual([
      '6.4-inch OLED',
      '4,800 mAh',
      '182 g',
    ]);
  });

  it('renders nothing without specs', () => {
    const { container } = render(<ProductSpecs specs={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
