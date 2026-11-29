'use client';

import { Button, FormActions, FormSection, Input, Select, Text, useForm } from '@hire-stella/ui';
import {
  type ActionError,
  type CartView,
  type CustomerView,
  type Emirate,
  routes,
  UAE_EMIRATES,
} from '@stella-shop/contracts';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CheckoutErrorAlert, showsInAlert } from '@/components/checkout/ContactStep';
import { setCheckoutAddress } from '@/lib/data/checkout-actions';
import { required, uaeMobile } from '@/lib/validation';

type AddressValues = {
  first_name: string;
  last_name: string;
  phone: string;
  province: string;
  city: string;
  address_1: string;
  address_2: string;
};

const RULES = {
  first_name: [required()],
  last_name: [required()],
  phone: [required(), uaeMobile],
  province: [required()],
  city: [required()],
  address_1: [required()],
};

const FIELDS = Object.keys(RULES).concat('address_2');

function isEmirate(value: string): value is Emirate {
  return (UAE_EMIRATES as readonly string[]).includes(value);
}

/** Saved address first, else the signed-in customer's name and phone, else empty. */
function initialValues(cart: CartView, customer: CustomerView | null): AddressValues {
  const saved = cart.shipping_address;
  if (saved) {
    return {
      first_name: saved.first_name,
      last_name: saved.last_name,
      phone: saved.phone,
      province: saved.province,
      city: saved.city,
      address_1: saved.address_1,
      address_2: saved.address_2,
    };
  }
  return {
    first_name: customer?.first_name ?? '',
    last_name: customer?.last_name ?? '',
    phone: customer?.phone ?? '',
    province: '',
    city: '',
    address_1: '',
    address_2: '',
  };
}

interface AddressStepProps {
  cart: CartView;
  customer: CustomerView | null;
}

/**
 * Checkout step 2 (PRD F6, F7): the UAE delivery address (billing is the same). Prefills from the bag's saved
 * address, else from the signed-in customer. Saves with setCheckoutAddress (which normalises the mobile number)
 * and moves to the cart's next step.
 */
export function AddressStep({ cart, customer }: AddressStepProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<ActionError | null>(null);

  const form = useForm<AddressValues>({
    initial: initialValues(cart, customer),
    rules: RULES,
    onSubmit: (values) => {
      if (pending || !isEmirate(values.province)) return;
      const province = values.province;
      setError(null);
      startTransition(async () => {
        const result = await setCheckoutAddress({
          first_name: values.first_name.trim(),
          last_name: values.last_name.trim(),
          phone: values.phone.trim(),
          address_1: values.address_1.trim(),
          address_2: values.address_2.trim(),
          city: values.city.trim(),
          province,
          country_code: 'ae',
          postal_code: '',
        });
        if (result.ok) {
          router.push(routes.checkout(result.data.next_step));
          return;
        }
        setError(result.error);
      });
    },
  });

  const bind = (name: keyof AddressValues) => {
    const field = form.field(name);
    return { ...field, error: field.error ?? error?.fieldErrors?.[name] };
  };

  return (
    <form noValidate onSubmit={form.handleSubmit} className="flex flex-col gap-4">
      {error && showsInAlert(error, FIELDS) && <CheckoutErrorAlert error={error} />}
      <FormSection columns={2}>
        <Input label="First name" autoComplete="given-name" {...bind('first_name')} />
        <Input label="Last name" autoComplete="family-name" {...bind('last_name')} />
      </FormSection>
      <Input
        label="Mobile"
        type="tel"
        autoComplete="tel"
        hint="UAE mobile, like 050 123 4567"
        {...bind('phone')}
      />
      <Select label="Emirate" autoComplete="address-level1" {...bind('province')}>
        <option value="" disabled>
          Choose your emirate
        </option>
        {UAE_EMIRATES.map((emirate) => (
          <option key={emirate} value={emirate}>
            {emirate}
          </option>
        ))}
      </Select>
      <Input label="Area or city" autoComplete="address-level2" {...bind('city')} />
      <Input label="Street address" autoComplete="address-line1" {...bind('address_1')} />
      <Input
        label="Building, villa or apartment (optional)"
        autoComplete="address-line2"
        {...bind('address_2')}
      />
      <div className="flex flex-col gap-1">
        <Text variant="micro" tone="muted">
          Country
        </Text>
        <Text>United Arab Emirates</Text>
      </div>
      <FormActions>
        <Button
          type="submit"
          variant="primary"
          density="product"
          fullWidth
          disabled={pending}
          loading={pending}
        >
          Continue to delivery
        </Button>
      </FormActions>
    </form>
  );
}
