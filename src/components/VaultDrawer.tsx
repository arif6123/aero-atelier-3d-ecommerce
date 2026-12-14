import {useState} from 'react';
import type {ValidatedPromo} from '../api/client';
import {type Product} from '../data/shoes';
import {FitImage} from './FitImage';

export interface BagItem {
  num: string;
  size: string;
  qty: number;
}

interface VaultDrawerProps {
  isOpen: boolean;
  products: readonly Product[];
  bag: BagItem[];
  appliedPromo: ValidatedPromo | null;
  promoError?: string | null;
  promoLoading?: boolean;
  selectedSize: string;
  onClose: () => void;
  onApplyPromoCode: (code: string) => void;
  onClearPromo: () => void;
  onUpdateQty: (idx: number, delta: number) => void;
  onRemove: (idx: number) => void;
  onExploreArchive: () => void;
  onProceed: () => void;
}

export function VaultDrawer({
  isOpen,
  products,
  bag,
  appliedPromo,
  promoError,
  promoLoading = false,
  onClose,
  onApplyPromoCode,
  onClearPromo,
  onUpdateQty,
  onRemove,
  onExploreArchive,
  onProceed,
}: VaultDrawerProps) {
  const [promoInput, setPromoInput] = useState('');

  const sub = bag.reduce((sum, item) => {
    const p = products.find((x) => x.num === item.num);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
  const disc = appliedPromo
    ? appliedPromo.discountType === 'PERCENT'
      ? Math.round((sub * appliedPromo.discountValue) / 100)
      : Math.min(sub, appliedPromo.discountValue)
    : 0;
  const total = Math.max(0, sub - disc);
  const freeShip = sub >= 150;
  const pct = sub === 0 ? 4 : Math.min(100, Math.round((sub / 150) * 100));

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
        aria-label="Console Vault Bag"
        className={`fixed top-0 right-0 bottom-0 w-[min(500px,100vw)] z-80 bg-[color-mix(in_srgb,var(--bgB)_84%,#1a120e_16%)] dark-theme:bg-[color-mix(in_srgb,var(--bgDeep)_88%,#000_12%)] backdrop-blur-[28px] border-l border-[var(--hairStrong)] text-[var(--ink)] flex flex-col py-7 px-[30px] transition-transform duration-550 ease-[cubic-bezier(.22,1,.36,1)] ${
          isOpen ? 'translate-x-0' : 'translate-x-[104%]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.14em] text-[var(--sub)]">
              AERO ATELIER // CONSOLE VAULT
            </div>
            <h2 className="mt-1 mb-0 text-[34px] font-black tracking-[-0.04em] leading-none">
              VAULT / BAG
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Vault"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white text-[var(--keyInk)] font-extrabold text-lg border-0 cursor-pointer grid place-items-center shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_16%,transparent)]"
          >
            ×
          </button>
        </div>

        {/* $150 Free-Shipping Capsule Bar */}
        <div className="mt-[18px]">
          <div className="flex justify-between items-center mb-[7px]">
            <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.08em] text-[var(--burnt)]">
              {freeShip
                ? 'FREE AIR EXPRESS UNLOCKED'
                : `ADD $${Math.max(0, 150 - sub)} FOR FREE AIR EXPRESS`}
            </span>
            <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[11px] font-bold text-[var(--sub)]">
              ${sub} / $150
            </span>
          </div>
          <div className="relative w-full h-[26px] rounded-full bg-white p-[3px] shadow-[0_4px_14px_color-mix(in_srgb,var(--sh)_14%,transparent)]">
            <div className="relative w-full h-full rounded-full overflow-hidden">
              <div
                className="relative h-full rounded-full bg-[var(--esp)] overflow-hidden transition-[width] duration-1000 ease-[cubic-bezier(.22,1,.36,1)]"
                style={{width: `${pct}%`}}
              >
                <div className="absolute right-0 inset-y-0 w-[18px] bg-[var(--tip)]" />
              </div>
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto my-[18px] border-t border-[var(--hair)]">
          {bag.length === 0 ? (
            <div className="py-12 px-2 text-center">
              <div className="font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.12em] text-[var(--sub)]">
                VAULT IS EMPTY
              </div>
              <p className="text-sm text-[var(--sub)] mt-2 mb-[18px]">
                Add any footwear silhouette from Hero, Archive, or Inspect 360°.
              </p>
              <button
                type="button"
                onClick={onExploreArchive}
                className="border font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.07em] py-2 px-4 rounded-full cursor-pointer bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)]"
              >
                EXPLORE ARCHIVE →
              </button>
            </div>
          ) : (
            bag.map((item, idx) => {
              const p = products.find((x) => x.num === item.num);
              if (!p) return null;
              return (
                <div
                  key={`${item.num}-${item.size}`}
                  className="grid grid-cols-[74px_minmax(0,1fr)_auto] gap-4 items-center py-4 border-b border-[var(--hair)]"
                >
                  <div className="w-[74px] h-[74px] rounded-full bg-[var(--disc)] border-[3px] border-white flex items-center justify-center shadow-[0_6px_16px_color-mix(in_srgb,var(--sh)_14%,transparent)]">
                    <div className="w-[82%]">
                      <FitImage product={p} width={p.w === 3504 ? 1600 : 420} />
                    </div>
                  </div>

                  <div>
                    <div className="text-[17px] font-extrabold tracking-[-0.02em]">{p.model}</div>
                    <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold text-[var(--sub)] mt-0.5">
                      {p.name.toUpperCase()} · US {item.size} · ${p.price}
                    </div>
                    <div className="flex items-center gap-2.5 mt-2.5">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, -1)}
                        className="w-7 h-7 rounded-full border-0 bg-white text-[var(--keyInk)] font-black text-[15px] cursor-pointer grid place-items-center shadow-[0_2px_8px_rgba(0,0,0,0.12)] hover:bg-[var(--esp)] hover:text-[var(--gold)]"
                      >
                        −
                      </button>
                      <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-sm font-extrabold min-w-4 text-center">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(idx, 1)}
                        className="w-7 h-7 rounded-full border-0 bg-white text-[var(--keyInk)] font-black text-[15px] cursor-pointer grid place-items-center shadow-[0_2px_8px_rgba(0,0,0,0.12)] hover:bg-[var(--esp)] hover:text-[var(--gold)]"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-3.5">
                    <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-base font-extrabold">
                      ${p.price * item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(idx)}
                      className="border border-[var(--hair)] bg-transparent text-[var(--sub)] font-[family-name:var(--mono)] text-[10px] font-bold py-[3px] px-2 rounded-full cursor-pointer hover:border-[var(--hairStrong)] hover:text-[var(--ink)]"
                    >
                      REMOVE
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Live Promo Validation + Totals + Proceed */}
        <div className="border-t border-[var(--hairStrong)] pt-4 flex flex-col gap-3">
          {appliedPromo ? (
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={onClearPromo}
                className="border font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.07em] py-1.5 px-3 rounded-full cursor-pointer transition-colors bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]"
              >
                {appliedPromo.code} ·{' '}
                {appliedPromo.discountType === 'PERCENT'
                  ? `-${appliedPromo.discountValue}%`
                  : `-$${appliedPromo.discountValue}`}{' '}
                APPLIED ×
              </button>
              <span className="font-[family-name:var(--mono)] text-xs font-extrabold text-[var(--burnt)]">
                -${disc}
              </span>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="PROMO CODE (E.G. AERO20)"
                  className="flex-1 min-w-0 py-1.5 px-3 rounded-full border border-[var(--hairStrong)] bg-white/45 dark-theme:bg-white/10 text-[var(--ink)] font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.06em] outline-none"
                />
                <button
                  type="button"
                  disabled={promoLoading || !promoInput.trim()}
                  onClick={() => onApplyPromoCode(promoInput)}
                  className="border font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.07em] py-1.5 px-3.5 rounded-full cursor-pointer transition-colors bg-transparent text-[var(--ink)] border-[var(--hairStrong)] hover:bg-[var(--esp)] hover:text-[var(--gold)] disabled:opacity-45"
                >
                  {promoLoading ? '...' : 'APPLY'}
                </button>
              </div>
              {promoError && (
                <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold text-red-600 dark-theme:text-red-400">
                  {promoError}
                </div>
              )}
            </div>
          )}

          <div className="flex items-baseline justify-between">
            <span className="font-[family-name:var(--mono)] text-xs font-bold tracking-[0.1em] text-[var(--sub)]">
              VAULT TOTAL
            </span>
            <span className="text-[30px] font-black tracking-[-0.03em] [font-variant-numeric:tabular-nums]">
              ${total}
            </span>
          </div>

          <button
            type="button"
            disabled={bag.length === 0}
            onClick={onProceed}
            className={`w-full border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[15px] font-extrabold py-[13px] px-[22px] cursor-pointer shadow-[0_12px_28px_color-mix(in_srgb,var(--sh)_28%,transparent)] transition-transform duration-300 hover:-translate-y-0.5 ${
              bag.length === 0 ? 'opacity-45 cursor-not-allowed' : ''
            }`}
          >
            PROCEED TO PASS →
          </button>
        </div>
      </aside>
    </>
  );
}
