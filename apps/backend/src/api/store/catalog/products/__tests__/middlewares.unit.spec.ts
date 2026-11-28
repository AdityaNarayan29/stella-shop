import type { MedusaRequest, MedusaResponse } from '@medusajs/framework/http';
import middlewares from '../../../../middlewares';

type Middleware = (req: MedusaRequest, res: MedusaResponse, next: (err?: unknown) => void) => unknown;

function catalogRoute() {
  const route = middlewares.routes?.find((r) => r.matcher === '/store/catalog/products');
  if (!route) {
    throw new Error('no /store/catalog/products middleware route');
  }
  return route;
}

async function run(query: Record<string, unknown>) {
  const [validate] = catalogRoute().middlewares as Middleware[];
  if (!validate) {
    throw new Error('no catalog validator middleware');
  }
  const req = { query, allowed: [] } as unknown as MedusaRequest;
  let error: unknown;
  await validate(req, {} as MedusaResponse, (err?: unknown) => {
    error = err;
  });
  return { req, error };
}

describe('middlewares: GET /store/catalog/products', () => {
  it('registers one GET validator for the catalog route', () => {
    const route = catalogRoute();
    expect(route.methods).toEqual(['GET']);
    expect(route.middlewares).toHaveLength(1);
  });

  it('puts the parsed query on req.validatedQuery', async () => {
    const { req, error } = await run({ region_id: 'reg_1', brand: 'Aurora', in_stock: '1', page_size: '48' });
    expect(error).toBeUndefined();
    expect(req.validatedQuery).toStrictEqual({
      region_id: 'reg_1',
      brand: ['Aurora'],
      in_stock: true,
      sort: 'featured',
      page: 1,
      page_size: 48,
    });
  });

  it.each([
    ['missing region_id', {}],
    ['price_max below price_min', { region_id: 'reg_1', price_min: '100', price_max: '50' }],
    ['unknown key', { region_id: 'reg_1', fields: 'id' }],
  ])('passes an invalid_data error to next for %s', async (_label, query) => {
    const { error } = await run(query);
    expect(error).toMatchObject({ type: 'invalid_data' });
  });
});
