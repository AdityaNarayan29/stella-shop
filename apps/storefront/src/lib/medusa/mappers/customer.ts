import type { CustomerView } from '@stella-shop/contracts';

/** The subset of Medusa's StoreCustomer (GET /store/customers/me) the storefront reads. */
export interface MedusaCustomer {
  id: string;
  email: string;
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
}

export function toCustomerView(customer: MedusaCustomer): CustomerView {
  const phone = customer.phone?.trim();
  return {
    id: customer.id,
    email: customer.email,
    first_name: customer.first_name ?? '',
    last_name: customer.last_name ?? '',
    phone: phone ? phone : null,
  };
}
