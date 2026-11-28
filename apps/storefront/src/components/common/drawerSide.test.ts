import { describe, expect, it } from 'vitest';
import { drawerSide } from './drawerSide';

describe('drawerSide', () => {
  it('opens from the right in left-to-right layouts', () => {
    expect(drawerSide('ltr')).toBe('right');
  });

  it('opens from the left in right-to-left layouts', () => {
    expect(drawerSide('rtl')).toBe('left');
  });
});
