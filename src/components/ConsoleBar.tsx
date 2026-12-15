import type {HeroLayout} from '../api/client';

export type AppView = 'hero' | 'archive' | 'pdp' | 'checkout' | 'confirmed' | 'admin';

interface ConsoleBarProps {
  view: AppView;
  heroLayout: HeroLayout;
  wishCount: number;
  bagCount: number;
  onSelectView: (v: AppView) => void;
  onOpenWishlist: () => void;
  onOpenBag: () => void;
}

export function ConsoleBar({
  view,
  heroLayout,
  wishCount,
  bagCount,
  onSelectView,
  onOpenWishlist,
  onOpenBag,
}: ConsoleBarProps) {
  const navBtnCls = (active: boolean) =>
    `border-0 rounded-full cursor-pointer whitespace-nowrap font-[inherit] text-[13px] font-semibold tracking-[-0.01em] py-[7px] px-4 small:text-[11.5px] small:py-1.5 small:px-3 transition-[background-color,color,box-shadow] duration-250 ${
      active
        ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_18%,transparent)]'
        : 'bg-transparent text-[var(--sub)] hover:text-[var(--ink)]'
    }`;

  const capsuleCls =
    'flex items-center rounded-full bg-[color-mix(in_srgb,var(--bgB)_46%,white_22%)] dark-theme:bg-[color-mix(in_srgb,var(--esp)_76%,transparent)] backdrop-blur-[20px] border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] dark-theme:border-white/14 shadow-[0_10px_30px_color-mix(in_srgb,var(--sh)_14%,transparent)] transition-[background-color,border-color] duration-400';

  const heartBtn = (
    <button
      type="button"
      onClick={onOpenWishlist}
      title="Open saved wishlist"
      aria-label={`Wishlist (${wishCount} saved)`}
      className="relative inline-flex items-center justify-center w-8 h-8 rounded-full border-0 bg-transparent text-[var(--ink)] cursor-pointer transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill={wishCount > 0 ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
      </svg>
      {wishCount > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[var(--burnt)] text-white font-[family-name:var(--mono)] text-[9px] font-extrabold leading-none grid place-items-center">
          {wishCount}
        </span>
      )}
    </button>
  );

  // Concept C: Split Three-Zone Floating Glass Capsules
  if (heroLayout === 'spatial') {
    return (
      <>
        <div
          aria-hidden="true"
          className={`fixed top-0 left-0 right-0 h-[calc(82*var(--u))] z-55 pointer-events-none transition-opacity duration-350 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bgA)_92%,transparent)_0%,color-mix(in_srgb,var(--bgA)_58%,transparent)_58%,transparent_100%)] ${
            view !== 'hero' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <header
          role="banner"
          className="fixed top-[calc(20*var(--u))] left-0 right-0 z-60 px-9 small:px-3 small:top-[10px] flex items-center justify-between gap-3 pointer-events-none"
        >
          {/* Left Capsule: Brand */}
          <button
            type="button"
            onClick={() => onSelectView('hero')}
            className={`${capsuleCls} pointer-events-auto gap-2 py-[9px] px-4 text-[13px] font-black tracking-[0.07em] text-[var(--ink)] whitespace-nowrap cursor-pointer font-[inherit] small:text-[11px] small:py-1.5 small:px-3`}
          >
            <span className="w-[8px] h-[8px] rounded-full bg-[var(--burnt)] shrink-0" />
            <span>AERO ATELIER</span>
          </button>

          {/* Center Capsule: Featured / Archive / 3D Studio */}
          <nav
            aria-label="Primary navigation"
            className={`${capsuleCls} pointer-events-auto p-[5px] gap-1`}
          >
            <button
              type="button"
              aria-current={view === 'hero' ? 'page' : undefined}
              onClick={() => onSelectView('hero')}
              className={navBtnCls(view === 'hero')}
            >
              Featured
            </button>
            <button
              type="button"
              aria-current={view === 'archive' ? 'page' : undefined}
              onClick={() => onSelectView('archive')}
              className={navBtnCls(view === 'archive')}
            >
              Archive
            </button>
            <button
              type="button"
              aria-current={view === 'pdp' ? 'page' : undefined}
              onClick={() => onSelectView('pdp')}
              className={`${navBtnCls(view === 'pdp')} small:hidden`}
            >
              3D Studio
            </button>
            <button
              type="button"
              aria-current={view === 'admin' ? 'page' : undefined}
              onClick={() => onSelectView('admin')}
              className={navBtnCls(view === 'admin')}
            >
              Admin
            </button>
          </nav>

          {/* Right Capsule: Heart | Bag · count */}
          <div className={`${capsuleCls} pointer-events-auto p-[5px] pl-2 gap-1.5`}>
            {heartBtn}
            <span className="w-px h-[18px] bg-[var(--hair)] shrink-0" />
            <button
              type="button"
              id="btn-bag-open"
              onClick={onOpenBag}
              className="inline-flex items-center gap-1.5 border-0 bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[13px] font-semibold py-[7px] px-3.5 rounded-full cursor-pointer whitespace-nowrap transition-transform duration-200 hover:-translate-y-px small:text-[11.5px] small:py-1.5 small:px-2.5"
            >
              <span>Bag</span>
              <span className="opacity-65">·</span>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] font-bold">
                {bagCount}
              </span>
            </button>
          </div>
        </header>
      </>
    );
  }

  // Concept A (used for Editorial & Minimal): Ultra-Minimal Single Floating Glass Pill
  return (
    <>
      <div
        aria-hidden="true"
        className={`fixed top-0 left-0 right-0 h-[calc(82*var(--u))] z-55 pointer-events-none transition-opacity duration-350 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--bgA)_92%,transparent)_0%,color-mix(in_srgb,var(--bgA)_58%,transparent)_58%,transparent_100%)] ${
          view !== 'hero' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <header
        role="banner"
        className={`fixed top-[calc(20*var(--u))] left-1/2 -translate-x-1/2 z-60 ${capsuleCls} gap-3 py-[6px] pl-4 pr-[7px] small:top-[10px] small:gap-2 small:py-1 small:pl-3 small:pr-1.5`}
      >
        <button
          type="button"
          onClick={() => onSelectView('hero')}
          className="inline-flex items-center gap-2 pr-1 text-[13px] font-black tracking-[0.07em] text-[var(--ink)] whitespace-nowrap cursor-pointer border-0 bg-transparent font-[inherit] small:text-[11px]"
        >
          <span className="w-[8px] h-[8px] rounded-full bg-[var(--burnt)] shrink-0" />
          <span>AERO ATELIER</span>
        </button>

        <span className="w-px h-[18px] bg-[var(--hair)] shrink-0 small:hidden" />

        <nav className="flex items-center gap-1" aria-label="Primary navigation">
          <button
            type="button"
            aria-current={view === 'hero' ? 'page' : undefined}
            onClick={() => onSelectView('hero')}
            className={navBtnCls(view === 'hero')}
          >
            Featured
          </button>
          <button
            type="button"
            aria-current={view === 'archive' ? 'page' : undefined}
            onClick={() => onSelectView('archive')}
            className={navBtnCls(view === 'archive' || view === 'pdp')}
          >
            Collection
          </button>
          <button
            type="button"
            aria-current={view === 'admin' ? 'page' : undefined}
            onClick={() => onSelectView('admin')}
            className={navBtnCls(view === 'admin')}
          >
            Admin
          </button>
        </nav>

        <span className="w-px h-[18px] bg-[var(--hair)] shrink-0 small:hidden" />

        <div className="flex items-center gap-2">
          {heartBtn}

          <button
            type="button"
            id="btn-bag-open"
            onClick={onOpenBag}
            className="inline-flex items-center gap-2 border-0 bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[13px] font-semibold tracking-[-0.01em] py-[7px] pl-3.5 pr-2.5 rounded-full cursor-pointer whitespace-nowrap transition-transform duration-200 hover:-translate-y-px small:text-[11.5px] small:py-1.5 small:pl-2.5 small:pr-2"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <path d="M3 6h18" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span>Bag</span>
            <span
              className={`inline-grid place-items-center min-w-[20px] h-[20px] px-1.5 rounded-full font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[11px] font-bold leading-none ${
                bagCount > 0
                  ? 'bg-[var(--burnt)] text-white dark-theme:bg-[var(--esp)] dark-theme:text-[var(--gold)]'
                  : 'bg-white/14 text-current dark-theme:bg-black/14'
              }`}
            >
              {bagCount}
            </span>
          </button>
        </div>
      </header>
    </>
  );
}
