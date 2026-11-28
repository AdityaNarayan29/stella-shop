import { FIXTURES } from '../fixtures';
import { CATEGORY_PRODUCTS } from '../index';
import { checkCategory, topLevelOf } from '../rules';

describe('mobiles-tablets seed data', () => {
  const authored = CATEGORY_PRODUCTS['mobiles-tablets'];
  const all = [...FIXTURES.filter((p) => topLevelOf(p.category) === 'mobiles-tablets'), ...authored];

  it('satisfies every category rule', () => {
    expect(checkCategory('mobiles-tablets', authored)).toEqual([]);
  });

  it('has exactly 28 products including the fixture aurora-x5-smartphone', () => {
    expect(authored).toHaveLength(27);
    expect(all).toHaveLength(28);
    expect(all.map((p) => p.handle)).toContain('aurora-x5-smartphone');
  });

  it('spreads products over the three leaves', () => {
    const count = (leaf: string) => all.filter((p) => p.category === leaf).length;
    expect(count('smartphones')).toBe(11);
    expect(count('tablets')).toBe(7);
    expect(count('mobile-accessories')).toBe(10);
  });
});
