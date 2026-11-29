'use client';

import { Drawer } from '@hire-stella/ui';
import { type CategoryNode, routes } from '@stella-shop/contracts';
import { ChevronDown, Menu as MenuIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { drawerSide, type TextDirection } from '@/components/common/drawerSide';

export interface CategoriesMenuProps {
  /** Top-level categories with their children (from listCategories()). */
  categories: CategoryNode[];
  dir?: TextDirection;
}

function byRank(a: CategoryNode, b: CategoryNode): number {
  return a.rank - b.rank;
}

function CategoryList({ categories, onNavigate }: { categories: CategoryNode[]; onNavigate: () => void }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
      {[...categories].sort(byRank).map((category) => (
        <li key={category.id} className="min-w-0">
          <Link
            href={routes.category(category.handle)}
            onClick={onNavigate}
            className="font-display text-hs-text hover:text-hs-signal-text block py-1 font-semibold"
          >
            {category.name}
          </Link>
          {category.children.length > 0 && (
            <ul className="mt-1 grid gap-1">
              {[...category.children].sort(byRank).map((child) => (
                <li key={child.id}>
                  <Link
                    href={routes.category(child.handle)}
                    onClick={onNavigate}
                    className="text-hs-text-muted hover:text-hs-text block py-1 text-sm"
                  >
                    {child.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

const triggerClass =
  'inline-flex h-10 cursor-pointer items-center gap-2 rounded-hs-button px-3 text-sm font-semibold text-hs-text ' +
  'hover:bg-hs-surface-2 focus-visible:outline-2 focus-visible:outline-hs-signal';

/**
 * "Categories" in the header. Desktop: a native `<details>` dropdown (opens without JavaScript, closes on outside
 * click, Escape or navigation). Mobile: a HireStella Drawer from the inline end of the page.
 */
export function CategoriesMenu({ categories, dir = 'ltr' }: CategoriesMenuProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const details = detailsRef.current;
    if (!details) return;
    const close = () => {
      details.open = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (details.open && event.target instanceof Node && !details.contains(event.target)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && details.open) {
        close();
        details.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const closeDropdown = () => {
    if (detailsRef.current) detailsRef.current.open = false;
  };

  return (
    <>
      <details ref={detailsRef} className="group relative hidden lg:block">
        <summary className={`${triggerClass} list-none [&::-webkit-details-marker]:hidden`}>
          Categories
          <ChevronDown
            size={16}
            strokeWidth={1.5}
            aria-hidden
            className="transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="bg-hs-surface border-hs-border shadow-hs-pop rounded-hs-card absolute start-0 top-full z-40 mt-2 w-[56rem] max-w-[calc(100vw-4rem)] border p-6">
          <nav aria-label="Categories">
            <CategoryList categories={categories} onNavigate={closeDropdown} />
          </nav>
        </div>
      </details>

      <button
        type="button"
        className={`${triggerClass} lg:hidden`}
        aria-haspopup="dialog"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen(true)}
      >
        <MenuIcon size={20} strokeWidth={1.5} aria-hidden />
        {/* Icon-only below 640 px so logo, menu, account and bag fit one row at 375 px; the name stays. */}
        <span className="sr-only sm:not-sr-only">Categories</span>
      </button>
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Categories"
        side={drawerSide(dir)}
        width={360}
      >
        {drawerOpen && (
          <nav aria-label="Categories">
            <CategoryList categories={categories} onNavigate={() => setDrawerOpen(false)} />
          </nav>
        )}
      </Drawer>
    </>
  );
}
