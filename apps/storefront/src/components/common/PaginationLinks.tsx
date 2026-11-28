import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export interface PaginationLinksProps {
  /** Current page, 1-based. */
  page: number;
  pageCount: number;
  /** Builds the URL of a page, e.g. `(p) => routes.orders(p)`. */
  hrefFor: (page: number) => string;
}

type PageEntry = number | 'gap';

/** Same windowing as HireStella `Pagination`: first, last, and the current page ±1, with gaps between. */
export function pageEntries(page: number, pageCount: number): PageEntry[] {
  const entries: PageEntry[] = [];
  for (let p = 1; p <= pageCount; p++) {
    if (p === 1 || p === pageCount || Math.abs(p - page) <= 1) {
      entries.push(p);
    } else if (entries[entries.length - 1] !== 'gap') {
      entries.push('gap');
    }
  }
  return entries;
}

/**
 * HireStella `Pagination` look (`hs-pages`) built from real `<a href>` links, so every page is crawlable and
 * works without JavaScript. Previous is omitted on the first page and next on the last.
 */
export function PaginationLinks({ page, pageCount, hrefFor }: PaginationLinksProps) {
  if (pageCount <= 1) return null;
  const current = Math.min(Math.max(1, page), pageCount);

  return (
    <nav aria-label="Pagination" className="hs-pages">
      {current > 1 && (
        <Link href={hrefFor(current - 1)} className="hs-pages__btn" aria-label="Previous page" rel="prev">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden className="rtl:rotate-180" />
        </Link>
      )}
      {pageEntries(current, pageCount).map((entry, index) =>
        entry === 'gap' ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: gaps have no identity of their own.
          <span key={`gap-${index}`} className="hs-pages__gap" aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={hrefFor(entry)}
            className={entry === current ? 'hs-pages__btn hs-pages__btn--on' : 'hs-pages__btn'}
            aria-current={entry === current ? 'page' : undefined}
            aria-label={`Page ${entry}`}
          >
            {entry}
          </Link>
        ),
      )}
      {current < pageCount && (
        <Link href={hrefFor(current + 1)} className="hs-pages__btn" aria-label="Next page" rel="next">
          <ChevronRight size={16} strokeWidth={1.5} aria-hidden className="rtl:rotate-180" />
        </Link>
      )}
    </nav>
  );
}
