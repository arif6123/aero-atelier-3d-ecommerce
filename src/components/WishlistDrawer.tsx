import {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Heart, ShoppingBag, Sparkles, Trash2} from 'lucide-react';
import type {Product} from '../data/shoes';
import {FitImage} from './FitImage';

interface WishlistDrawerProps {
  isOpen: boolean;
  products: readonly Product[];
  wishlist: ReadonlySet<string>;
  selectedSize: string;
  onClose: () => void;
  onRemove: (num: string) => void;
  onMoveToBag: (product: Product, size: string, sourceRect?: DOMRect | null) => void;
  onInspectProduct: (productIdx: number) => void;
  onExploreArchive: () => void;
}

export function WishlistDrawer({
  isOpen,
  products,
  wishlist,
  selectedSize,
  onClose,
  onRemove,
  onMoveToBag,
  onInspectProduct,
  onExploreArchive,
}: WishlistDrawerProps) {
  const [itemSizes, setItemSizes] = useState<Record<string, string>>({});
  const thumbRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const savedEntries = products
    .map((product, index) => ({product, index}))
    .filter(({product}) => wishlist.has(product.num));

  const savedTotal = savedEntries.reduce((sum, {product}) => sum + product.price, 0);

  const resolveSize = (product: Product) => {
    const picked = itemSizes[product.num];
    if (picked) return picked;
    const avail = product.sizes;
    if (avail && avail.length > 0 && !avail.includes(selectedSize)) {
      return avail[0];
    }
    return selectedSize;
  };

  const handleMoveAll = () => {
    savedEntries.forEach(({product}, i) => {
      const sz = resolveSize(product);
      const rect = thumbRefs.current[product.num]?.getBoundingClientRect() ?? null;
      window.setTimeout(() => {
        onMoveToBag(product, sz, rect);
      }, i * 90);
    });
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-75 bg-[color-mix(in_srgb,var(--sh)_38%,transparent)] backdrop-blur-[8px] transition-opacity duration-400 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved Wishlist"
        className={`fixed top-0 right-0 bottom-0 w-[min(500px,100vw)] z-80 bg-[color-mix(in_srgb,var(--bgB)_84%,#1a120e_16%)] dark-theme:bg-[color-mix(in_srgb,var(--bgDeep)_88%,#000_12%)] backdrop-blur-[28px] border-l border-[var(--hairStrong)] text-[var(--ink)] flex flex-col py-7 px-[30px] transition-transform duration-550 ease-[cubic-bezier(.22,1,.36,1)] ${
          isOpen ? 'translate-x-0' : 'translate-x-[104%]'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.14em] text-[var(--sub)]">
              AERO ATELIER // SAVED ARCHIVE
            </div>
            <div className="mt-1 flex items-baseline gap-2.5">
              <h2 className="m-0 text-[34px] font-black tracking-[-0.04em] leading-none">
                WISHLIST
              </h2>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-xs font-extrabold px-2 py-0.5 rounded-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] text-[var(--sub)]">
                {savedEntries.length}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Wishlist"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white text-[var(--keyInk)] font-extrabold text-lg border-0 cursor-pointer grid place-items-center shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_16%,transparent)]"
          >
            ×
          </button>
        </div>

        {/* Saved Items List */}
        <div className="flex-1 overflow-y-auto my-[18px] border-t border-[var(--hair)] pr-0.5">
          {savedEntries.length === 0 ? (
            <div className="py-14 px-3 text-center">
              <div className="w-12 h-12 mx-auto rounded-full bg-[color-mix(in_srgb,var(--ink)_8%,transparent)] grid place-items-center text-[var(--sub)]">
                <Heart className="w-5 h-5" />
              </div>
              <div className="mt-4 font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.12em] text-[var(--sub)]">
                NO SAVED SILHOUETTES
              </div>
              <p className="text-sm text-[var(--sub)] mt-2 mb-[18px] max-w-[300px] mx-auto">
                Tap the heart on any silhouette in Hero or 360° Inspect to curate your personal
                vault list.
              </p>
              <button
                type="button"
                onClick={onExploreArchive}
                className="border font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.07em] py-2 px-4 rounded-full cursor-pointer bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]"
              >
                EXPLORE COLLECTION →
              </button>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {savedEntries.map(({product, index}) => {
                const activeSize = resolveSize(product);
                const sizeOptions =
                  product.sizes && product.sizes.length > 0
                    ? product.sizes
                    : ['7', '8', '9', '10', '11', '12'];

                return (
                  <motion.div
                    key={product.num}
                    layout
                    initial={{opacity: 0, y: 12}}
                    animate={{opacity: 1, y: 0}}
                    exit={{opacity: 0, x: 40, height: 0, paddingTop: 0, paddingBottom: 0}}
                    transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
                    className="grid grid-cols-[74px_minmax(0,1fr)] gap-4 items-center py-4 border-b border-[var(--hair)] overflow-hidden"
                  >
                    {/* Medallion Thumbnail */}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectProduct(index);
                      }}
                      title={`Inspect ${product.model} in 360°`}
                      className="p-0 border-0 bg-transparent cursor-pointer group"
                    >
                      <div
                        ref={(el) => {
                          thumbRefs.current[product.num] = el;
                        }}
                        className="w-[74px] h-[74px] rounded-full bg-[var(--disc)] border-[3px] border-white flex items-center justify-center shadow-[0_6px_16px_color-mix(in_srgb,var(--sh)_14%,transparent)] transition-transform duration-300 group-hover:scale-105"
                      >
                        <div className="w-[82%]">
                          <FitImage product={product} width={product.w === 3504 ? 1600 : 420} />
                        </div>
                      </div>
                    </button>

                    {/* Details & Actions */}
                    <div className="min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onInspectProduct(index);
                            }}
                            className="p-0 border-0 bg-transparent text-left text-[17px] font-extrabold tracking-[-0.02em] text-[var(--ink)] cursor-pointer hover:underline truncate block max-w-full"
                          >
                            {product.model}
                          </button>
                          <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold text-[var(--sub)] mt-0.5 truncate">
                            {product.name.toUpperCase()} · {product.cat.toUpperCase()}
                          </div>
                        </div>
                        <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-base font-extrabold shrink-0">
                          ${product.price}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-3">
                        {/* Quick Size Picker */}
                        <label className="inline-flex items-center gap-1 rounded-full border border-[var(--hairStrong)] bg-white/45 dark-theme:bg-white/10 px-2.5 py-1">
                          <span className="font-[family-name:var(--mono)] text-[9.5px] font-bold tracking-[0.06em] text-[var(--sub)]">
                            US
                          </span>
                          <select
                            aria-label={`Select size for ${product.model}`}
                            value={activeSize}
                            onChange={(e) =>
                              setItemSizes((prev) => ({...prev, [product.num]: e.target.value}))
                            }
                            className="bg-transparent border-0 outline-none font-[family-name:var(--mono)] text-[11px] font-extrabold text-[var(--ink)] cursor-pointer pr-0.5"
                          >
                            {sizeOptions.map((sz) => (
                              <option key={sz} value={sz} className="text-black">
                                {sz}
                              </option>
                            ))}
                          </select>
                        </label>

                        {/* 1-Click Move to Bag */}
                        <button
                          type="button"
                          onClick={() => {
                            const rect =
                              thumbRefs.current[product.num]?.getBoundingClientRect() ?? null;
                            onMoveToBag(product, activeSize, rect);
                          }}
                          className="inline-flex items-center gap-1.5 border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[family-name:var(--mono)] text-[10.5px] font-extrabold tracking-[0.06em] py-1.5 px-3 cursor-pointer transition-transform duration-150 hover:-translate-y-px"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>MOVE TO BAG</span>
                        </button>

                        {/* Remove */}
                        <button
                          type="button"
                          onClick={() => onRemove(product.num)}
                          title="Remove from wishlist"
                          aria-label={`Remove ${product.model} from wishlist`}
                          className="ml-auto inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--hair)] bg-transparent text-[var(--sub)] cursor-pointer hover:border-[var(--hairStrong)] hover:text-[var(--ink)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[var(--hairStrong)] pt-4 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="font-[family-name:var(--mono)] text-xs font-bold tracking-[0.1em] text-[var(--sub)]">
              SAVED VALUE
            </span>
            <span className="text-[28px] font-black tracking-[-0.03em] [font-variant-numeric:tabular-nums]">
              ${savedTotal}
            </span>
          </div>

          {savedEntries.length > 0 ? (
            <button
              type="button"
              onClick={handleMoveAll}
              className="w-full inline-flex items-center justify-center gap-2 border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.1em] py-3.5 px-5 cursor-pointer shadow-[0_8px_24px_color-mix(in_srgb,var(--sh)_24%,transparent)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>MOVE ALL {savedEntries.length} TO BAG →</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onExploreArchive}
              className="w-full border border-[var(--hairStrong)] rounded-full bg-transparent text-[var(--ink)] font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.1em] py-3.5 px-5 cursor-pointer hover:bg-[var(--esp)] hover:text-[var(--gold)] transition-colors"
            >
              BROWSE ALL SILHOUETTES →
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
