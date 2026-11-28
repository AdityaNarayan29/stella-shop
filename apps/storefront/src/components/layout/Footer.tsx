import { Footer as HireStellaFooter, Logo, Text } from '@hire-stella/ui';
import { type CategoryNode, routes, type Theme } from '@stella-shop/contracts';
import { ThemeToggle } from './ThemeToggle';

export interface FooterProps {
  /** Top-level categories (from listCategories()). */
  categories: CategoryNode[];
  theme: Theme;
}

export const FOOTER_LEGAL = '© 2026 Stella Shop. Demo store with original mock data.';

/**
 * Shop footer (E1 only). Columns "Shop" and "Account"; no "Help" column because the MVP has no help pages.
 */
export function Footer({ categories, theme }: FooterProps) {
  const columns = [
    {
      title: 'Shop',
      links: [...categories]
        .sort((a, b) => a.rank - b.rank)
        .map((category) => ({ label: category.name, href: routes.category(category.handle) })),
    },
    {
      title: 'Account',
      links: [
        { label: 'Sign in', href: routes.login() },
        { label: 'Orders', href: routes.orders() },
      ],
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[var(--hs-content-max)] px-4 sm:px-6 lg:px-8">
      <HireStellaFooter
        logo={
          <span className="flex items-center gap-2">
            <Logo variant="symbol" surface="auto" width={32} alt="" aria-hidden />
            <Text as="span" variant="h4" className="font-display">
              Stella Shop
            </Text>
          </span>
        }
        tagline="Everyday essentials, from phones to pantry."
        columns={columns}
        legal={
          <>
            <span className="min-w-0 flex-1 text-[var(--hs-text-muted)]">{FOOTER_LEGAL}</span>
            <ThemeToggle theme={theme} />
          </>
        }
      />
    </div>
  );
}
