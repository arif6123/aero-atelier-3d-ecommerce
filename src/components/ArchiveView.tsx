import {useEffect, useMemo, useState, type RefObject} from 'react';
import {
  shoeAr,
  type FootwearCategory,
  type Product,
  type ShoeSize,
  type ThemePalette,
} from '../data/shoes';
import {FitImage} from './FitImage';

export type ArchiveSort = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export interface ArchiveFilters {
  gender: 'all' | 'men' | 'women';
  cat: 'ALL' | FootwearCategory;
  colour: string;
  price: 'all' | '150' | '200';
  size: string;
  query: string;
}

interface ArchiveViewProps {
  active: boolean;
  products: readonly Product[];
  themes: Record<string, ThemePalette>;
  sizes: readonly ShoeSize[];
  scrollRef: RefObject<HTMLElement | null>;
  filters: ArchiveFilters;
  selectedSize: string;
  onUpdateFilters: (patch: Partial<ArchiveFilters>) => void;
  onResetFilters: () => void;
  onPreviewTheme: (themeName: string) => void;
  onInspectProduct: (idx: number) => void;
  onQuickAdd: (product: Product, size: string, sourceRect: DOMRect) => void;
}

const ARCH_CATS: readonly ('ALL' | FootwearCategory)[] = [
  'ALL',
  'Sneakers',
  'Running',
  'Boots',
  'Loafers',
  'Sandals',
  'Formal',
];

const SORT_OPTIONS: readonly {id: ArchiveSort; label: string}[] = [
  {id: 'featured', label: 'Featured'},
  {id: 'newest', label: 'Newest'},
  {id: 'price-asc', label: 'Price: Low–High'},
  {id: 'price-desc', label: 'Price: High–Low'},
];

const PAGE_SIZE_OPTIONS = [8, 12, 16] as const;

function buildPageRange(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 5) return Array.from({length: total}, (_, i) => i + 1);
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function ArchiveView({
  active,
  products,
  themes,
  sizes,
  scrollRef,
  filters,
  selectedSize,
  onUpdateFilters,
  onResetFilters,
  onPreviewTheme,
  onInspectProduct,
  onQuickAdd,
}: ArchiveViewProps) {
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [sortBy, setSortBy] = useState<ArchiveSort>('featured');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(8);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (filters.gender !== 'all' && p.gender !== 'unisex' && p.gender !== filters.gender) return false;
      if (filters.cat !== 'ALL' && p.cat !== filters.cat) return false;
      if (filters.colour !== 'ALL' && p.name !== filters.colour) return false;
      if (filters.price === '150' && p.price > 150) return false;
      if (filters.price === '200' && p.price > 200) return false;
      if (filters.size !== 'all' && !p.sizes.includes(filters.size)) return false;
      if (
        q &&
        !`${p.model} ${p.cat} ${p.name} ${p.num} ${p.specs.join(' ')}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'newest') return [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return list;
  }, [filters, products, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [filters, sortBy, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginated = useMemo(
    () => filtered.slice(startIndex, startIndex + pageSize),
    [filtered, startIndex, pageSize],
  );
  const rangeStart = filtered.length === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(filtered.length, startIndex + pageSize);
  const pageRange = useMemo(() => buildPageRange(safePage, totalPages), [safePage, totalPages]);

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (clamped === safePage) return;
    setPage(clamped);
    scrollRef.current?.scrollTo({top: 0, behavior: 'smooth'});
  };

  const drawerFilterCount =
    (filters.colour !== 'ALL' ? 1 : 0) +
    (filters.price !== 'all' ? 1 : 0) +
    (filters.size !== 'all' ? 1 : 0);

  const hasAnyActiveFilter =
    drawerFilterCount > 0 ||
    filters.gender !== 'all' ||
    filters.cat !== 'ALL' ||
    filters.query.trim().length > 0;

  const activeColourTheme = filters.colour !== 'ALL' ? themes[filters.colour] : undefined;

  return (
    <>
      <section
        ref={scrollRef}
        id="view-archive"
        aria-label="Footwear Spatial Archive"
        className={`fixed inset-0 z-10 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] transition-[opacity,transform] duration-520 ease-[cubic-bezier(.22,1,.36,1)] ${
          active
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none translate-y-[14px]'
        }`}
      >
        <div className="max-w-[1360px] mx-auto pt-[calc(94*var(--u))] px-12 pb-24 small:pt-20 small:px-[18px] small:pb-16">
          {/* Row 1: Balanced Single-Row Editorial Header */}
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] max-[1040px]:flex max-[1040px]:flex-wrap items-end max-[1040px]:justify-between gap-x-5 gap-y-4 pb-5 border-b border-[var(--hair)]">
            {/* Left: Eyebrow + Crisp Title with inline superscript count */}
            <div className="shrink-0">
              <div className="font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.16em] text-[var(--sub)] uppercase whitespace-nowrap">
                FULL SEASON DROP · {products.length} SILHOUETTES
              </div>
              <div className="mt-1 flex items-start gap-1.5">
                <h1 className="m-0 text-[clamp(28px,2.8vw,40px)] font-black tracking-[-0.045em] leading-[0.95] text-[var(--ink)]">
                  ARCHIVE
                </h1>
                <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[13px] font-bold text-[var(--sub)] leading-none mt-0.5">
                  {filtered.length}
                </span>
              </div>
            </div>

            {/* Center: Refined Segmented Gender Pill */}
            <div className="flex justify-center">
              <div
                role="tablist"
                aria-label="Gender filter"
                className="inline-flex items-center p-1 rounded-full bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/8 border border-[color-mix(in_srgb,var(--ink)_10%,transparent)] backdrop-blur-[12px] shrink-0"
              >
                {(
                  [
                    {id: 'all', label: 'All'},
                    {id: 'men', label: 'Men'},
                    {id: 'women', label: 'Women'},
                  ] as const
                ).map((g) => {
                  const isAct = filters.gender === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      role="tab"
                      aria-selected={isAct}
                      onClick={() => onUpdateFilters({gender: g.id})}
                      className={`border-0 rounded-full py-1.5 px-4 text-[13px] font-bold tracking-[-0.01em] cursor-pointer transition-[background-color,color,box-shadow] duration-250 font-[inherit] whitespace-nowrap ${
                        isAct
                          ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_18%,transparent)]'
                          : 'bg-transparent text-[var(--sub)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Minimal Search + Filters Drawer Trigger + Sort */}
            <div className="flex items-center gap-2 shrink-0 flex-nowrap max-[640px]:flex-wrap">
              <div className="flex items-center gap-2 h-9 px-3.5 rounded-full bg-[color-mix(in_srgb,#fff_40%,transparent)] dark-theme:bg-white/8 border border-[color-mix(in_srgb,var(--ink)_10%,transparent)] backdrop-blur-[12px] w-[178px] xl:w-[204px] small:w-[155px] focus-within:border-[var(--hairStrong)] transition-colors">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  className="text-[var(--sub)] shrink-0"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  value={filters.query}
                  onChange={(e) => onUpdateFilters({query: e.target.value})}
                  placeholder="Search silhouettes..."
                  aria-label="Search footwear"
                  className="border-0 bg-transparent outline-none w-full text-[var(--ink)] font-[inherit] text-[12.5px] font-semibold placeholder:text-[var(--sub)] placeholder:opacity-75"
                />
              </div>

              <button
                type="button"
                onClick={() => setFilterDrawerOpen(true)}
                className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full border text-[12.5px] font-bold cursor-pointer transition-all font-[inherit] backdrop-blur-[12px] whitespace-nowrap ${
                  drawerFilterCount > 0
                    ? 'bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]'
                    : 'bg-[color-mix(in_srgb,#fff_40%,transparent)] dark-theme:bg-white/8 text-[var(--ink)] border-[color-mix(in_srgb,var(--ink)_10%,transparent)] hover:border-[var(--hairStrong)]'
                }`}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                >
                  <line x1="4" y1="6" x2="20" y2="6" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="18" x2="20" y2="18" />
                  <circle cx="9" cy="6" r="2" fill="currentColor" />
                  <circle cx="15" cy="12" r="2" fill="currentColor" />
                  <circle cx="11" cy="18" r="2" fill="currentColor" />
                </svg>
                <span>Filters</span>
                {drawerFilterCount > 0 && (
                  <span className="inline-grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--burnt)] text-white dark-theme:bg-[var(--esp)] dark-theme:text-[var(--gold)] font-[family-name:var(--mono)] text-[10px] font-extrabold leading-none">
                    {drawerFilterCount}
                  </span>
                )}
              </button>

              <div className="relative inline-flex items-center h-9 rounded-full bg-[color-mix(in_srgb,#fff_40%,transparent)] dark-theme:bg-white/8 border border-[color-mix(in_srgb,var(--ink)_10%,transparent)] backdrop-blur-[12px] px-3 whitespace-nowrap">
                <span className="text-[12px] font-semibold text-[var(--sub)] mr-1 leading-none select-none">
                  Sort:
                </span>
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ArchiveSort)}
                  className="h-full border-0 bg-transparent text-[var(--ink)] font-[inherit] text-[12.5px] font-bold leading-none outline-none cursor-pointer pr-0.5 py-0"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="text-black bg-white">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Row 2: Calm Text-Only Category Strip + Active Filter Chips */}
          <div className="flex items-center justify-between gap-4 flex-wrap py-4 mb-5">
            <nav
              aria-label="Silhouette categories"
              className="flex items-center gap-6 flex-wrap small:gap-4"
            >
              {ARCH_CATS.map((cat) => {
                const isAct = filters.cat === cat;
                const label = cat === 'ALL' ? 'All' : cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onUpdateFilters({cat})}
                    className={`relative border-0 bg-transparent py-1 px-0 cursor-pointer font-[inherit] text-[13.5px] tracking-[-0.01em] transition-colors duration-200 after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-[var(--ink)] after:transition-transform after:duration-250 after:origin-left ${
                      isAct
                        ? 'text-[var(--ink)] font-extrabold after:scale-x-100'
                        : 'text-[var(--sub)] font-semibold hover:text-[var(--ink)] after:scale-x-0'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            {/* Active Filter Chips (only shown when filters are applied) */}
            {hasAnyActiveFilter && (
              <div className="flex items-center gap-2 flex-wrap">
                {filters.colour !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({colour: 'ALL'})}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,#fff_42%,transparent)] dark-theme:bg-white/10 text-[var(--ink)] text-[11.5px] font-bold cursor-pointer hover:border-[var(--hairStrong)]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/80 shrink-0"
                      style={{background: activeColourTheme?.bgA ?? 'var(--burnt)'}}
                    />
                    <span>{filters.colour}</span>
                    <span className="opacity-65 ml-0.5">×</span>
                  </button>
                )}

                {filters.size !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({size: 'all'})}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,#fff_42%,transparent)] dark-theme:bg-white/10 text-[var(--ink)] text-[11.5px] font-bold cursor-pointer hover:border-[var(--hairStrong)]"
                  >
                    <span>US {filters.size}</span>
                    <span className="opacity-65">×</span>
                  </button>
                )}

                {filters.price !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({price: 'all'})}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,#fff_42%,transparent)] dark-theme:bg-white/10 text-[var(--ink)] text-[11.5px] font-bold cursor-pointer hover:border-[var(--hairStrong)]"
                  >
                    <span>≤ ${filters.price}</span>
                    <span className="opacity-65">×</span>
                  </button>
                )}

                {filters.query.trim() && (
                  <button
                    type="button"
                    onClick={() => onUpdateFilters({query: ''})}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,#fff_42%,transparent)] dark-theme:bg-white/10 text-[var(--ink)] text-[11.5px] font-bold cursor-pointer hover:border-[var(--hairStrong)]"
                  >
                    <span>&ldquo;{filters.query.trim()}&rdquo;</span>
                    <span className="opacity-65">×</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onResetFilters}
                  className="border-0 bg-transparent text-[var(--sub)] hover:text-[var(--ink)] text-[12px] font-bold cursor-pointer px-1"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Clean 4-Column Editorial Card Grid */}
          <div className="grid grid-cols-4 gap-5 max-[1179px]:grid-cols-2 max-[640px]:grid-cols-1">
            {filtered.length === 0 ? (
              <div className="col-span-full py-20 px-6 text-center rounded-3xl border border-[var(--hair)] bg-[color-mix(in_srgb,#fff_22%,transparent)] dark-theme:bg-white/5">
                <div className="font-[family-name:var(--mono)] text-[13px] font-extrabold tracking-[0.12em] text-[var(--sub)]">
                  0 SILHOUETTES MATCH THESE FILTERS
                </div>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-4 border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-sm font-extrabold py-3 px-6 cursor-pointer shadow-[0_12px_28px_color-mix(in_srgb,var(--sh)_24%,transparent)]"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              paginated.map((p) => {
                const idx = products.indexOf(p);
                const wideShoe = shoeAr(p) > 1.7;
                return (
                  <article
                    key={p.num}
                    onMouseEnter={() => onPreviewTheme(p.name)}
                    onClick={() => onInspectProduct(idx)}
                    className="group/cell relative rounded-[22px] p-5 pb-5 border border-[color-mix(in_srgb,#fff_42%,transparent)] dark-theme:border-white/12 bg-[color-mix(in_srgb,#fff_26%,transparent)] dark-theme:bg-white/[0.05] backdrop-blur-[10px] flex flex-col justify-between min-h-[348px] cursor-pointer overflow-hidden transition-[transform,background-color,box-shadow,border-color] duration-400 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:bg-[color-mix(in_srgb,#fff_38%,transparent)] dark-theme:hover:bg-white/[0.08] hover:shadow-[0_20px_44px_color-mix(in_srgb,var(--sh)_14%,transparent)]"
                  >
                    {/* Top: Subtle Watermark Number + New/Theme Tag */}
                    <div className="relative z-2 flex items-start justify-between">
                      <span className="text-[40px] font-black tracking-[-0.05em] leading-[0.85] text-[color-mix(in_srgb,var(--ink)_18%,transparent)] dark-theme:text-white/16 [font-variant-numeric:tabular-nums] transition-colors duration-300 group-hover/cell:text-[color-mix(in_srgb,var(--ink)_30%,transparent)]">
                        {p.num}
                      </span>
                      {p.isNew ? (
                        <span className="inline-flex items-center gap-1.5 font-[family-name:var(--mono)] text-[9.5px] font-extrabold tracking-[0.1em] py-1 px-2.5 rounded-full bg-[color-mix(in_srgb,var(--burnt)_14%,transparent)] text-[var(--burnt)]">
                          NEW
                        </span>
                      ) : (
                        <span className="font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.08em] text-[var(--sub)] opacity-80">
                          {p.name.toUpperCase()}
                        </span>
                      )}
                    </div>

                    {/* Center: Floating Silhouette */}
                    <div className="relative z-2 h-[190px] grid place-items-center my-2">
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[66%] h-[16px] rounded-full blur-[5px] bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--sh)_28%,transparent),transparent_72%)] transition-[transform,opacity] duration-550 ease-[cubic-bezier(.22,1,.36,1)] group-hover/cell:scale-x-[1.16] group-hover/cell:opacity-65" />
                      <div
                        className={`transition-transform duration-550 ease-[cubic-bezier(.22,1,.36,1)] will-change-transform group-hover/cell:-translate-y-2 group-hover/cell:-rotate-3 group-hover/cell:scale-[1.06] ${
                          wideShoe ? 'w-[88%] max-w-[260px]' : 'w-[76%] max-w-[230px]'
                        }`}
                      >
                        <FitImage product={p} width={p.w === 3504 ? 1600 : 800} />
                      </div>
                    </div>

                    {/* Bottom: Crisp Name, Category, Price & Quick Add */}
                    <div className="relative z-2 flex items-end justify-between gap-2 pt-3">
                      <div className="min-w-0">
                        <div className="text-[18px] font-extrabold tracking-[-0.025em] leading-[1.15] text-[var(--ink)] whitespace-nowrap overflow-hidden text-ellipsis">
                          {p.model}
                        </div>
                        <div className="mt-0.5 text-[12px] font-semibold text-[var(--sub)]">
                          {p.cat}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-[family-name:var(--mono)] text-[15px] font-extrabold text-[var(--ink)] [font-variant-numeric:tabular-nums]">
                          ${p.price}
                        </span>
                        <button
                          type="button"
                          title="Quick add to bag"
                          aria-label={`Add ${p.model} to bag`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const sz = filters.size !== 'all' ? filters.size : selectedSize;
                            const stageEl = e.currentTarget.closest('article')?.querySelector('img');
                            const rect = stageEl?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
                            onQuickAdd(p, sz, rect);
                          }}
                          className="w-8 h-8 rounded-full border-0 bg-white/90 text-[var(--keyInk)] font-[inherit] text-lg font-extrabold leading-none grid place-items-center cursor-pointer shadow-[0_4px_12px_color-mix(in_srgb,var(--sh)_14%,transparent)] transition-[transform,background-color] duration-250 hover:scale-110 hover:bg-[var(--esp)] hover:text-[var(--gold)]"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Editorial Frosted Pagination Bar */}
          {filtered.length > 0 && (
            <div className="mt-10 pt-6 border-t border-[var(--hair)] flex items-center justify-between gap-4 flex-wrap">
              {/* Left: Telemetry range readout */}
              <div className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[11px] font-bold tracking-[0.1em] text-[var(--sub)] uppercase">
                SHOWING {String(rangeStart).padStart(2, '0')}–{String(rangeEnd).padStart(2, '0')} OF{' '}
                {String(filtered.length).padStart(2, '0')} SILHOUETTES
              </div>

              {/* Center: Frosted Glass Pill Page Controls */}
              {totalPages > 1 && (
                <nav
                  aria-label="Collection pagination"
                  className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/8 border border-[color-mix(in_srgb,var(--ink)_10%,transparent)] backdrop-blur-[14px] shadow-[0_8px_24px_color-mix(in_srgb,var(--sh)_10%,transparent)]"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => goToPage(safePage - 1)}
                    aria-label="Previous page"
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border-0 bg-transparent text-[var(--ink)] font-[inherit] text-[12.5px] font-bold cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <span>←</span>
                    <span className="small:hidden">Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {pageRange.map((item, idx) =>
                      item === 'ellipsis' ? (
                        <span
                          key={`ellipsis-${idx}`}
                          className="w-7 text-center font-[family-name:var(--mono)] text-xs font-bold text-[var(--sub)] select-none"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={item}
                          type="button"
                          aria-current={item === safePage ? 'page' : undefined}
                          onClick={() => goToPage(item)}
                          className={`w-8 h-8 rounded-full border-0 font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[12px] font-extrabold cursor-pointer transition-[background-color,color,transform,box-shadow] duration-200 ${
                            item === safePage
                              ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_20%,transparent)]'
                              : 'bg-transparent text-[var(--sub)] hover:text-[var(--ink)] hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]'
                          }`}
                        >
                          {String(item).padStart(2, '0')}
                        </button>
                      ),
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => goToPage(safePage + 1)}
                    aria-label="Next page"
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border-0 bg-transparent text-[var(--ink)] font-[inherit] text-[12.5px] font-bold cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    <span className="small:hidden">Next</span>
                    <span>→</span>
                  </button>
                </nav>
              )}

              {/* Right: Compact Per-Page Selector */}
              <div className="inline-flex items-center gap-2">
                <span className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.1em] text-[var(--sub)] uppercase">
                  PER PAGE
                </span>
                <div className="inline-flex items-center p-0.5 rounded-full bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/8 border border-[color-mix(in_srgb,var(--ink)_10%,transparent)] backdrop-blur-[12px]">
                  {PAGE_SIZE_OPTIONS.map((sz) => {
                    const isAct = pageSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setPageSize(sz)}
                        className={`border-0 rounded-full h-7 px-2.5 font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[11px] font-extrabold cursor-pointer transition-colors ${
                          isAct
                            ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]'
                            : 'bg-transparent text-[var(--sub)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Slide-Over Filter Drawer (Progressive Disclosure for Colourway, Price, Size) */}
      <div
        onClick={() => setFilterDrawerOpen(false)}
        className={`fixed inset-0 z-75 bg-[color-mix(in_srgb,var(--sh)_32%,transparent)] backdrop-blur-[6px] transition-opacity duration-350 ${
          filterDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Filter Archive"
        className={`fixed top-0 right-0 bottom-0 w-[min(420px,100vw)] z-80 bg-[color-mix(in_srgb,var(--bgB)_90%,#fff_10%)] dark-theme:bg-[color-mix(in_srgb,var(--bgDeep)_92%,#000_8%)] backdrop-blur-[28px] border-l border-[var(--hairStrong)] text-[var(--ink)] flex flex-col p-7 transition-transform duration-450 ease-[cubic-bezier(.22,1,.36,1)] ${
          filterDrawerOpen ? 'translate-x-0' : 'translate-x-[104%]'
        }`}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--hair)]">
          <div>
            <div className="font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.14em] text-[var(--sub)]">
              AERO ATELIER // REFINE ARCHIVE
            </div>
            <h2 className="mt-1 mb-0 text-2xl font-black tracking-[-0.03em]">Filters</h2>
          </div>
          <button
            type="button"
            aria-label="Close Filters"
            onClick={() => setFilterDrawerOpen(false)}
            className="w-9 h-9 rounded-full bg-white text-[var(--keyInk)] font-extrabold text-lg border-0 cursor-pointer grid place-items-center shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_14%,transparent)]"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-5 flex flex-col gap-6">
          {/* Colourway Swatches */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.1em] text-[var(--sub)]">
                COLOURWAY
              </span>
              {filters.colour !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({colour: 'ALL'})}
                  className="border-0 bg-transparent text-[11px] font-bold text-[var(--burnt)] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {Object.keys(themes).map((tName) => {
                const t = themes[tName];
                const isAct = filters.colour === tName;
                return (
                  <button
                    key={tName}
                    type="button"
                    onMouseEnter={() => onPreviewTheme(tName)}
                    onClick={() => {
                      onPreviewTheme(tName);
                      onUpdateFilters({colour: isAct ? 'ALL' : tName});
                    }}
                    className={`flex items-center gap-2 py-2 px-2.5 rounded-xl border text-left text-[12px] font-bold cursor-pointer transition-all font-[inherit] ${
                      isAct
                        ? 'bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]'
                        : 'bg-white/45 dark-theme:bg-white/8 text-[var(--ink)] border-[var(--hair)] hover:border-[var(--hairStrong)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-white/80 shrink-0 shadow-xs"
                      style={{background: `linear-gradient(135deg, ${t.bgA}, ${t.bgB})`}}
                    />
                    <span className="truncate">{tName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Cap */}
          <div>
            <div className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.1em] text-[var(--sub)] mb-3">
              PRICE RANGE
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'all', label: 'All Prices'},
                  {id: '150', label: 'Under $150'},
                  {id: '200', label: 'Under $200'},
                ] as const
              ).map((pr) => {
                const isAct = filters.price === pr.id;
                return (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => onUpdateFilters({price: pr.id})}
                    className={`py-2 px-2.5 rounded-xl border text-[12px] font-bold cursor-pointer transition-all font-[inherit] ${
                      isAct
                        ? 'bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]'
                        : 'bg-white/45 dark-theme:bg-white/8 text-[var(--ink)] border-[var(--hair)] hover:border-[var(--hairStrong)]'
                    }`}
                  >
                    {pr.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* US Size Matrix */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.1em] text-[var(--sub)]">
                US SIZE
              </span>
              {filters.size !== 'all' && (
                <button
                  type="button"
                  onClick={() => onUpdateFilters({size: 'all'})}
                  className="border-0 bg-transparent text-[11px] font-bold text-[var(--burnt)] cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {sizes.map((sz) => {
                const isAct = filters.size === sz.us;
                return (
                  <button
                    key={sz.us}
                    type="button"
                    onClick={() => onUpdateFilters({size: isAct ? 'all' : sz.us})}
                    className={`py-2 px-1.5 rounded-xl border font-[family-name:var(--mono)] text-[12px] font-extrabold cursor-pointer transition-all ${
                      isAct
                        ? 'bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]'
                        : 'bg-white/45 dark-theme:bg-white/8 text-[var(--ink)] border-[var(--hair)] hover:border-[var(--hairStrong)]'
                    }`}
                  >
                    US {sz.us}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--hairStrong)] flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onResetFilters();
              setSortBy('featured');
            }}
            className="flex-1 py-3 px-4 rounded-full border border-[var(--hairStrong)] bg-transparent text-[var(--ink)] font-[inherit] text-[13px] font-bold cursor-pointer hover:bg-white/25"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(false)}
            className="flex-[1.6] py-3 px-4 rounded-full border-0 bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[13px] font-extrabold cursor-pointer shadow-[0_10px_24px_color-mix(in_srgb,var(--sh)_22%,transparent)]"
          >
            Show {filtered.length} {filtered.length === 1 ? 'Silhouette' : 'Silhouettes'}
          </button>
        </div>
      </aside>
    </>
  );
}
