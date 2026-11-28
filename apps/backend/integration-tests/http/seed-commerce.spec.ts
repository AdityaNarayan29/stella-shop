import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils';
import { medusaIntegrationTestRunner } from '@medusajs/test-utils';
import { seedCommerce } from '../../src/scripts/seed/commerce';
import { writeDevPublishableKey } from '../../src/scripts/seed/util/dev-publishable-key';

jest.setTimeout(120 * 1000);

const COUNTED_ENTITIES = [
  'region',
  'sales_channel',
  'stock_location',
  'shipping_option',
  'shipping_option_type',
  'api_key',
  'tax_region',
  'fulfillment_set',
  'service_zone',
  'shipping_profile',
  'price_preference',
  'customer',
  'order',
] as const;

async function countRecords(container: MedusaContainer): Promise<Record<string, number>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const counts: Record<string, number> = {};
  for (const entity of COUNTED_ENTITIES) {
    const { data } = await query.graph({ entity, fields: ['id'] });
    counts[entity] = data.length;
  }
  return counts;
}

medusaIntegrationTestRunner({
  testSuite: ({ getContainer }) => {
    describe('seedCommerce', () => {
      it('is idempotent: a second run creates nothing new', async () => {
        const container = getContainer();
        const first = await seedCommerce(container);
        const afterFirst = await countRecords(container);

        const second = await seedCommerce(container);
        const afterSecond = await countRecords(container);

        expect(afterSecond).toEqual(afterFirst);
        expect(second).toEqual(first);
        expect(afterFirst.shipping_option).toBe(2);
        expect(afterFirst.customer).toBe(0);
        expect(afterFirst.order).toBe(0);
      });

      it('flips a pre-existing region price preference to VAT inclusive on re-run', async () => {
        const container = getContainer();
        const setup = await seedCommerce(container);
        const pricing = container.resolve(Modules.PRICING);
        const [before] = await pricing.listPricePreferences({
          attribute: 'region_id',
          value: setup.regionId,
        });
        if (!before) {
          throw new Error('region price preference missing');
        }
        // A DB seeded before issue #10 was fixed has the region preference stored as tax exclusive.
        await pricing.updatePricePreferences(before.id, { is_tax_inclusive: false });

        await seedCommerce(container);

        const after = await pricing.listPricePreferences({ attribute: 'region_id', value: setup.regionId });
        expect(after).toEqual([expect.objectContaining({ id: before.id, is_tax_inclusive: true })]);
      });

      it('links the commerce records as contracts/seed.md requires', async () => {
        const container = getContainer();
        const setup = await seedCommerce(container);
        const query = container.resolve(ContainerRegistrationKeys.QUERY);

        const { data: locations } = await query.graph({
          entity: 'stock_location',
          fields: ['name', 'sales_channels.id', 'fulfillment_sets.id', 'fulfillment_providers.id'],
          filters: { id: setup.stockLocationId },
        });
        expect(locations[0]).toMatchObject({
          name: 'Dubai Warehouse',
          sales_channels: [{ id: setup.salesChannelId }],
          fulfillment_sets: [{ id: setup.fulfillmentSetId }],
          fulfillment_providers: [{ id: 'manual_manual' }],
        });

        const { data: regions } = await query.graph({
          entity: 'region',
          fields: ['currency_code', 'countries.iso_2', 'payment_providers.id'],
          filters: { id: setup.regionId },
        });
        expect(regions[0]).toMatchObject({
          currency_code: 'aed',
          countries: [{ iso_2: 'ae' }],
          payment_providers: [{ id: 'pp_system_default' }],
        });

        const { data: taxRegions } = await query.graph({
          entity: 'tax_region',
          fields: ['country_code', 'provider_id'],
        });
        expect(taxRegions).toEqual([
          expect.objectContaining({ country_code: 'ae', provider_id: 'tp_system' }),
        ]);

        const { data: keys } = await query.graph({
          entity: 'api_key',
          fields: ['type', 'sales_channels.id'],
          filters: { id: setup.publishableKeyId },
        });
        expect(keys[0]).toMatchObject({
          type: 'publishable',
          sales_channels: [{ id: setup.salesChannelId }],
        });

        const { data: preferences } = await query.graph({
          entity: 'price_preference',
          fields: ['attribute', 'value', 'is_tax_inclusive'],
          filters: { attribute: 'currency_code', value: 'aed' },
        });
        expect(preferences).toEqual([expect.objectContaining({ is_tax_inclusive: true })]);

        const { data: regionPreferences } = await query.graph({
          entity: 'price_preference',
          fields: ['attribute', 'value', 'is_tax_inclusive'],
          filters: { attribute: 'region_id', value: setup.regionId },
        });
        expect(regionPreferences).toEqual([expect.objectContaining({ is_tax_inclusive: true })]);

        const { data: stores } = await query.graph({
          entity: 'store',
          fields: ['name', 'default_sales_channel_id', 'supported_currencies.currency_code'],
        });
        expect(stores[0]).toMatchObject({
          name: 'Stella Shop',
          default_sales_channel_id: setup.salesChannelId,
          supported_currencies: [{ currency_code: 'aed' }],
        });
      });

      it('writes the publishable key token to the dev key file', async () => {
        const setup = await seedCommerce(getContainer());
        const dir = await mkdtemp(join(tmpdir(), 'stella-seed-'));
        try {
          const path = await writeDevPublishableKey(setup.publishableKeyToken, join(dir, '.stella', 'key'));
          expect((await readFile(path, 'utf8')).trim()).toBe(setup.publishableKeyToken);
          expect(setup.publishableKeyToken).toMatch(/^pk_/);
        } finally {
          await rm(dir, { recursive: true, force: true });
        }
      });
    });
  },
});
