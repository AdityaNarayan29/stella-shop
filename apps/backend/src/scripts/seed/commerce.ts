import type { IFulfillmentModuleService, Logger, MedusaContainer } from '@medusajs/framework/types';
import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils';
import {
  createApiKeysWorkflow,
  createPricePreferencesWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateRegionsWorkflow,
  updateStoresWorkflow,
} from '@medusajs/medusa/core-flows';
import { SEED_COMMERCE } from '../../lib/contracts-runtime';
import { idsOf } from './util/ids';

/** IDs of the commerce records every other seed step (and the integration tests) builds on. */
export interface CommerceSetup {
  storeId: string;
  regionId: string;
  salesChannelId: string;
  stockLocationId: string;
  fulfillmentSetId: string;
  serviceZoneId: string;
  shippingProfileId: string;
  shippingOptionIds: string[];
  publishableKeyId: string;
  publishableKeyToken: string;
}

const MANUAL_FULFILLMENT_PROVIDER_ID = 'manual_manual';

/**
 * Creates the commerce setup from contracts/seed.md → Commerce setup (`SEED_COMMERCE`). Idempotent: every step
 * looks up the existing record by name, title, code or country first and only creates what is missing, and links
 * are only added when absent. Never creates customers or orders.
 */
export async function seedCommerce(container: MedusaContainer): Promise<CommerceSetup> {
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER);

  const salesChannelId = await ensureSalesChannel(container);
  const regionId = await ensureRegion(container);
  await ensureOptionalPaymentProviders(container, regionId);
  const storeId = await ensureStore(container, salesChannelId, regionId);
  await ensureTaxInclusivePrices(container, regionId);
  await ensureTaxRegion(container);
  const stockLocationId = await ensureStockLocation(container, salesChannelId);
  const shippingProfileId = await ensureShippingProfile(container);
  const { fulfillmentSetId, serviceZoneId } = await ensureFulfillmentSet(container, stockLocationId);
  const shippingOptionIds = await ensureShippingOptions(container, {
    regionId,
    serviceZoneId,
    shippingProfileId,
  });
  const { publishableKeyId, publishableKeyToken } = await ensurePublishableKey(container, salesChannelId);

  logger.info(
    `seed: commerce setup ready (region ${regionId}, sales channel ${salesChannelId}, ` +
      `stock location ${stockLocationId}, ${shippingOptionIds.length} shipping options)`,
  );

  return {
    storeId,
    regionId,
    salesChannelId,
    stockLocationId,
    fulfillmentSetId,
    serviceZoneId,
    shippingProfileId,
    shippingOptionIds,
    publishableKeyId,
    publishableKeyToken,
  };
}

async function ensureSalesChannel(container: MedusaContainer): Promise<string> {
  const service = container.resolve(Modules.SALES_CHANNEL);
  const { name } = SEED_COMMERCE.sales_channel;
  const [existing] = await service.listSalesChannels({ name });
  if (existing) {
    return existing.id;
  }
  const { result } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name, description: 'Stella Shop storefront' }] },
  });
  return firstId(result, 'sales channel');
}

async function ensureRegion(container: MedusaContainer): Promise<string> {
  const service = container.resolve(Modules.REGION);
  const { region } = SEED_COMMERCE;
  const [existing] = await service.listRegions({ name: region.name });
  if (existing) {
    return existing.id;
  }
  const { result } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: region.name,
          currency_code: region.currency_code,
          countries: [...region.countries],
          payment_providers: [...region.payment_providers],
          automatic_taxes: region.automatic_taxes,
          // Medusa adds a region_id price preference for every region; shipping prices resolve with the region
          // context, so it must be VAT inclusive too or delivery gets VAT added on top (issue #10).
          is_tax_inclusive: true,
        },
      ],
    },
  });
  return firstId(result, 'region');
}

/** Stripe's card provider id when medusa-config registers it (STRIPE_API_KEY set). */
export const STRIPE_PROVIDER_ID = 'pp_stripe_stripe';

/**
 * Adds optional payment providers that are registered in this environment (today only Stripe) to the region, so
 * the storefront offers them. Never removes one, and does nothing when the provider is not registered, so the
 * seed stays idempotent with or without Stripe keys.
 */
async function ensureOptionalPaymentProviders(container: MedusaContainer, regionId: string): Promise<void> {
  const payments = container.resolve(Modules.PAYMENT);
  const registered = await payments.listPaymentProviders({ id: [STRIPE_PROVIDER_ID], is_enabled: true });
  if (registered.length === 0) return;

  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { data } = await query.graph({
    entity: 'region',
    fields: ['payment_providers.id'],
    filters: { id: regionId },
  });
  const current = (data[0]?.payment_providers ?? []).flatMap((p: { id?: string } | null) => (p?.id ? [p.id] : []));
  if (current.includes(STRIPE_PROVIDER_ID)) return;
  await updateRegionsWorkflow(container).run({
    input: { selector: { id: regionId }, update: { payment_providers: [...current, STRIPE_PROVIDER_ID] } },
  });
}

async function ensureStore(
  container: MedusaContainer,
  salesChannelId: string,
  regionId: string,
): Promise<string> {
  const service = container.resolve(Modules.STORE);
  const [store] = await service.listStores({}, { relations: ['supported_currencies'] });
  if (!store) {
    throw new Error('seed: Medusa has no store record; run migrations first');
  }
  const { default_currency, name } = SEED_COMMERCE.store;
  const currencies = store.supported_currencies ?? [];
  const alreadySet =
    store.name === name &&
    store.default_sales_channel_id === salesChannelId &&
    store.default_region_id === regionId &&
    currencies.length === 1 &&
    currencies[0]?.currency_code === default_currency &&
    currencies[0]?.is_default === true;
  if (!alreadySet) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          name,
          supported_currencies: [{ currency_code: default_currency, is_default: true }],
          default_sales_channel_id: salesChannelId,
          default_region_id: regionId,
        },
      },
    });
  }
  return store.id;
}

/**
 * AED prices are VAT inclusive: price preference currency_code=aed and region_id=<UAE region> both have
 * is_tax_inclusive=true. The region preference wins for prices resolved with a region context (shipping options),
 * so existing DBs seeded before the fix get theirs flipped to true on re-run.
 */
async function ensureTaxInclusivePrices(container: MedusaContainer, regionId: string): Promise<void> {
  const preferences = [
    ...SEED_COMMERCE.tax_inclusive_currencies.map((currency) => ({
      attribute: 'currency_code',
      value: currency,
    })),
    { attribute: 'region_id', value: regionId },
  ];
  for (const preference of preferences) {
    await ensureTaxInclusivePreference(container, preference);
  }
}

async function ensureTaxInclusivePreference(
  container: MedusaContainer,
  { attribute, value }: { attribute: string; value: string },
): Promise<void> {
  const service = container.resolve(Modules.PRICING);
  const [existing] = await service.listPricePreferences({ attribute, value });
  if (existing) {
    if (!existing.is_tax_inclusive) {
      await service.updatePricePreferences(existing.id, { is_tax_inclusive: true });
    }
    return;
  }
  await createPricePreferencesWorkflow(container).run({
    input: [{ attribute, value, is_tax_inclusive: true }],
  });
}

async function ensureTaxRegion(container: MedusaContainer): Promise<void> {
  const service = container.resolve(Modules.TAX);
  const { tax } = SEED_COMMERCE;
  const regions = await service.listTaxRegions({ country_code: tax.country_code });
  const existing = regions.find((region) => !region.parent_id);
  if (existing) {
    if (existing.provider_id !== tax.provider_id) {
      await service.updateTaxRegions({ id: existing.id, provider_id: tax.provider_id });
    }
    return;
  }
  await createTaxRegionsWorkflow(container).run({
    input: [
      {
        country_code: tax.country_code,
        provider_id: tax.provider_id,
        default_tax_rate: { ...tax.default_rate },
      },
    ],
  });
}

async function ensureStockLocation(container: MedusaContainer, salesChannelId: string): Promise<string> {
  const service = container.resolve(Modules.STOCK_LOCATION);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const { stock_location } = SEED_COMMERCE;

  let [location] = await service.listStockLocations({ name: stock_location.name });
  if (!location) {
    const { result } = await createStockLocationsWorkflow(container).run({
      input: { locations: [{ name: stock_location.name, address: { ...stock_location.address } }] },
    });
    location = result[0];
  }
  if (!location) {
    throw new Error('seed: could not create the stock location');
  }

  const { data } = await query.graph({
    entity: 'stock_location',
    fields: ['id', 'sales_channels.id', 'fulfillment_providers.id'],
    filters: { id: location.id },
  });
  const linked = data[0];
  const channelIds = idsOf(linked?.sales_channels);
  if (!channelIds.includes(salesChannelId)) {
    await linkSalesChannelsToStockLocationWorkflow(container).run({
      input: { id: location.id, add: [salesChannelId] },
    });
  }
  const providerIds = idsOf(linked?.fulfillment_providers);
  if (!providerIds.includes(MANUAL_FULFILLMENT_PROVIDER_ID)) {
    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: MANUAL_FULFILLMENT_PROVIDER_ID },
    });
  }
  return location.id;
}

async function ensureShippingProfile(container: MedusaContainer): Promise<string> {
  const service = container.resolve<IFulfillmentModuleService>(Modules.FULFILLMENT);
  const { shipping_profile } = SEED_COMMERCE;
  const [existing] = await service.listShippingProfiles({ type: shipping_profile.type });
  if (existing) {
    return existing.id;
  }
  const { result } = await createShippingProfilesWorkflow(container).run({
    input: { data: [{ name: shipping_profile.name, type: shipping_profile.type }] },
  });
  return firstId(result, 'shipping profile');
}

async function ensureFulfillmentSet(
  container: MedusaContainer,
  stockLocationId: string,
): Promise<{ fulfillmentSetId: string; serviceZoneId: string }> {
  const service = container.resolve<IFulfillmentModuleService>(Modules.FULFILLMENT);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const { fulfillment_set } = SEED_COMMERCE;

  let [set] = await service.listFulfillmentSets(
    { name: fulfillment_set.name },
    { relations: ['service_zones', 'service_zones.geo_zones'] },
  );
  if (!set) {
    set = await service.createFulfillmentSets({
      name: fulfillment_set.name,
      type: fulfillment_set.type,
      service_zones: [{ name: fulfillment_set.service_zone, geo_zones: [{ ...fulfillment_set.geo_zone }] }],
    });
  }
  let zone = set.service_zones?.find((candidate) => candidate.name === fulfillment_set.service_zone);
  if (!zone) {
    zone = await service.createServiceZones({
      name: fulfillment_set.service_zone,
      fulfillment_set_id: set.id,
      geo_zones: [{ ...fulfillment_set.geo_zone }],
    });
  }

  const { data } = await query.graph({
    entity: 'stock_location',
    fields: ['id', 'fulfillment_sets.id'],
    filters: { id: stockLocationId },
  });
  const setIds = idsOf(data[0]?.fulfillment_sets);
  if (!setIds.includes(set.id)) {
    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: stockLocationId },
      [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
    });
  }
  return { fulfillmentSetId: set.id, serviceZoneId: zone.id };
}

async function ensureShippingOptions(
  container: MedusaContainer,
  ids: { regionId: string; serviceZoneId: string; shippingProfileId: string },
): Promise<string[]> {
  const service = container.resolve<IFulfillmentModuleService>(Modules.FULFILLMENT);
  const optionIds: string[] = [];
  for (const option of SEED_COMMERCE.shipping_options) {
    const [existing] = await service.listShippingOptions({
      name: option.name,
      service_zone: { id: ids.serviceZoneId },
    });
    if (existing) {
      optionIds.push(existing.id);
      continue;
    }
    // Reuse the option type when it exists (a type's code is unique per option set), otherwise create it inline.
    const [existingType] = await service.listShippingOptionTypes({ code: option.type.code });
    const typeInput = existingType ? { type_id: existingType.id } : { type: { ...option.type } };
    const { result } = await createShippingOptionsWorkflow(container).run({
      input: [
        {
          name: option.name,
          price_type: option.price_type,
          provider_id: option.provider_id,
          service_zone_id: ids.serviceZoneId,
          shipping_profile_id: ids.shippingProfileId,
          ...typeInput,
          prices: [
            { currency_code: SEED_COMMERCE.region.currency_code, amount: option.price_aed },
            { region_id: ids.regionId, amount: option.price_aed },
          ],
          rules: option.rules.map((rule) => ({ ...rule })),
        },
      ],
    });
    optionIds.push(firstId(result, `shipping option ${option.name}`));
  }
  return optionIds;
}

async function ensurePublishableKey(
  container: MedusaContainer,
  salesChannelId: string,
): Promise<{ publishableKeyId: string; publishableKeyToken: string }> {
  const service = container.resolve(Modules.API_KEY);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const { title } = SEED_COMMERCE.publishable_key;

  const keys = await service.listApiKeys({ title, type: 'publishable' });
  let key = keys.find((candidate) => !candidate.revoked_at);
  if (!key) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: { api_keys: [{ title, type: 'publishable', created_by: '' }] },
    });
    key = result[0];
  }
  if (!key) {
    throw new Error('seed: could not create the publishable key');
  }

  const { data } = await query.graph({
    entity: 'api_key',
    fields: ['id', 'sales_channels.id'],
    filters: { id: key.id },
  });
  const channelIds = idsOf(data[0]?.sales_channels);
  if (!channelIds.includes(salesChannelId)) {
    await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [salesChannelId] } });
  }
  return { publishableKeyId: key.id, publishableKeyToken: key.token };
}

function firstId(records: ReadonlyArray<{ id: string }>, what: string): string {
  const id = records[0]?.id;
  if (!id) {
    throw new Error(`seed: could not create the ${what}`);
  }
  return id;
}
