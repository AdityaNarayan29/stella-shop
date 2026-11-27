import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SearchField } from '../SearchField';

vi.mock('@hire-stella/ui', () => import('@/components/common/__fixtures__/hire-stella-ui'));

describe('SearchField', () => {
  it('is a GET form to /search with a q input', () => {
    render(<SearchField />);

    const form = screen.getByRole('searchbox').closest('form') as HTMLFormElement;
    expect(form.tagName).toBe('FORM');
    expect(form).toHaveAttribute('action', '/search');
    expect(form).toHaveAttribute('method', 'get');

    const input = screen.getByRole('searchbox', { name: 'Search products' });
    expect(input).toHaveAttribute('name', 'q');
    expect(form).toContainElement(input);
  });

  it('can be submitted without JavaScript', () => {
    render(<SearchField />);
    expect(screen.getByRole('button', { name: 'Search' })).toHaveAttribute('type', 'submit');
  });

  it('shows the current query', () => {
    render(<SearchField defaultValue="chai" />);
    expect(screen.getByRole('searchbox', { name: 'Search products' })).toHaveValue('chai');
  });
});
