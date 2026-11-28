import type { ReactNode } from 'react';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getCart, getCustomer, getTheme, listCategories } from '@/lib/data';

/** Header + footer shell for every shop page (E1 only). */
export default async function ShopLayout({ children }: { children: ReactNode }) {
  const [categories, customer, cart, theme] = await Promise.all([
    listCategories(),
    getCustomer(),
    getCart(),
    getTheme(),
  ]);
  const itemCount = cart?.item_count ?? 0;

  return (
    <>
      <Header categories={categories} customer={customer} itemCount={itemCount} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer categories={categories} theme={theme} />
    </>
  );
}
