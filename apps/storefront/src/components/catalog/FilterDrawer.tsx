'use client';

import { Badge, Button, Drawer } from '@hire-stella/ui';
import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { type DrawerSide, drawerSide } from '@/components/common/drawerSide';
import { FilterPanel, type FilterPanelProps } from './FilterPanel';

export interface FilterDrawerProps extends FilterPanelProps {
  /** Number of active filters, shown as a badge on the mobile "Filters" button. */
  activeCount: number;
}

/**
 * Listing filters placement. Below 1024 px: a "Filters" button opening a HireStella Drawer from the inline end of
 * the page. At 1024 px and up: the panel inline as a sidebar. Switching is CSS only (no media queries in JS), so
 * server and client markup always match.
 */
export function FilterDrawer({ activeCount, ...panelProps }: FilterDrawerProps) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<DrawerSide>('right');

  function openDrawer() {
    setSide(drawerSide(document.dir === 'rtl' ? 'rtl' : 'ltr'));
    setOpen(true);
  }

  return (
    <>
      <div className="lg:hidden">
        <Button
          type="button"
          variant="secondary"
          density="product"
          signal={false}
          iconLeft={<SlidersHorizontal size={16} strokeWidth={1.5} aria-hidden />}
          aria-label={activeCount > 0 ? `Filters, ${activeCount} active` : undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={openDrawer}
        >
          Filters
          {activeCount > 0 && (
            <Badge tone="neutral" className="ms-2" aria-hidden>
              {activeCount}
            </Badge>
          )}
        </Button>
        <Drawer open={open} onClose={() => setOpen(false)} title="Filters" side={side} width={360}>
          {open && <FilterPanel {...panelProps} />}
        </Drawer>
      </div>
      <aside aria-label="Filters" className="hidden lg:block">
        <FilterPanel {...panelProps} />
      </aside>
    </>
  );
}
