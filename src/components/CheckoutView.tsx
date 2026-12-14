import type {ValidatedPromo} from '../api/client';
import {type Product} from '../data/shoes';
import {FitImage} from './FitImage';
import type {BagItem} from './VaultDrawer';

interface CheckoutViewProps {
  active: boolean;
  products: readonly Product[];
  bag: BagItem[];
  appliedPromo: ValidatedPromo | null;
  delivery: 'standard' | 'express';
  payRail: string;
  customerName: string;
  customerAddress: string;
  submitting?: boolean;
  orderError?: string | null;
  onBackToBag: () => void;
  onSelectDelivery: (d: 'standard' | 'express') => void;
  onSelectPayRail: (rail: string) => void;
  onUpdateAddress: (name: string, addr: string) => void;
  onAuthorizePay: () => void;
}

const PAY_RAILS = [
  {id: 'VISA •••• 4242', label: 'VISA •••• 4242'},
  {id: 'EXPRESS PAY BIOMETRIC', label: 'EXPRESS PAY'},
  {id: 'COLLECTOR COD', label: 'PAY ON DELIVERY'},
] as const;

export function CheckoutView({
  active,
  products,
  bag,
  appliedPromo,
  delivery,
  payRail,
  customerName,
  customerAddress,
  submitting = false,
  orderError,
  onBackToBag,
  onSelectDelivery,
  onSelectPayRail,
  onUpdateAddress,
  onAuthorizePay,
}: CheckoutViewProps) {
  const sub = bag.reduce((sum, item) => {
    const p = products.find((x) => x.num === item.num);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
  const disc = appliedPromo
    ? appliedPromo.discountType === 'PERCENT'
      ? Math.round((sub * appliedPromo.discountValue) / 100)
      : Math.min(sub, appliedPromo.discountValue)
    : 0;
  const shipCost = delivery === 'express' ? 15 : 0;
  const total = Math.max(0, sub - disc + shipCost);
  const pts = Math.max(180, total * 2);

  return (
    <section
      id="view-checkout"
      aria-label="Collector Dispatch Pass Checkout"
      className={`fixed inset-0 z-10 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] transition-[opacity,transform] duration-520 ease-[cubic-bezier(.22,1,.36,1)] ${
        active
          ? 'opacity-100 pointer-events-auto translate-y-0'
          : 'opacity-0 pointer-events-none translate-y-[14px]'
      }`}
    >
      <div className="max-w-[1280px] mx-auto pt-[calc(96*var(--u))] px-12 pb-16 grid grid-cols-[minmax(0,1.2fr)_minmax(340px,0.8fr)] gap-11 items-start small:grid-cols-[minmax(0,1fr)] small:pt-20 small:px-[18px] small:pb-16">
        <div className="border-t-2 border-[var(--ink)] pt-[22px] flex flex-col gap-6">
          <div className="flex items-center justify-between flex-wrap gap-2.5">
            <div>
              <div className="font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.15em] text-[var(--sub)]">
                AERO ATELIER // CHECKOUT
              </div>
              <h1 className="mt-1 mb-0 text-[clamp(30px,3.6vw,48px)] font-black tracking-[-0.045em] leading-[0.98]">
                ORDER CHECKOUT
              </h1>
            </div>
            <button
              type="button"
              onClick={onBackToBag}
              className="inline-flex items-center gap-2 border border-[var(--hairStrong)] bg-transparent text-[var(--ink)] font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.08em] py-[7px] px-3.5 rounded-full cursor-pointer hover:bg-[var(--esp)] hover:text-[var(--gold)] hover:border-[var(--esp)]"
            >
              ← EDIT VAULT
            </button>
          </div>

          {/* 01 Delivery Telemetry Selector + Animated SVG Flight Route */}
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.12em] text-[var(--sub)] mb-2.5">
              01 · DELIVERY TELEMETRY
            </div>
            <div className="grid grid-cols-2 small:grid-cols-1 border-t border-b border-[var(--hairStrong)]">
              <button
                type="button"
                onClick={() => onSelectDelivery('standard')}
                className={`relative text-left border-0 rounded-none py-4 px-[18px] cursor-pointer transition-[background-color,color] duration-280 font-[inherit] ${
                  delivery === 'standard'
                    ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] before:content-[""] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-[var(--tip)]'
                    : 'bg-transparent text-[var(--ink)] hover:bg-[color-mix(in_srgb,#fff_16%,transparent)]'
                }`}
              >
                <div className="font-[family-name:var(--mono)] text-[10.5px] font-extrabold tracking-[0.1em] opacity-78">
                  STANDARD COURIER
                </div>
                <div className="text-xl font-black my-1">FREE · 3–5 DAYS</div>
                <div className="font-[family-name:var(--mono)] text-[10.5px] opacity-75">
                  GROUND CARBON-NEUTRAL
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectDelivery('express')}
                className={`relative text-left border-0 border-l small:border-l-0 small:border-t border-[var(--hairStrong)] rounded-none py-4 px-[18px] cursor-pointer transition-[background-color,color] duration-280 font-[inherit] ${
                  delivery === 'express'
                    ? 'bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] before:content-[""] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:bg-[var(--tip)]'
                    : 'bg-transparent text-[var(--ink)] hover:bg-[color-mix(in_srgb,#fff_16%,transparent)]'
                }`}
              >
                <div className="font-[family-name:var(--mono)] text-[10.5px] font-extrabold tracking-[0.1em] opacity-78">
                  AERO AIR EXPRESS
                </div>
                <div className="text-xl font-black my-1">$15 · NEXT-DAY</div>
                <div className="font-[family-name:var(--mono)] text-[10.5px] opacity-75">
                  PRIORITY FLIGHT DISPATCH
                </div>
              </button>
            </div>

            <div className="relative border-t border-[var(--hair)] border-b border-b-[var(--hairStrong)] pt-3.5 pb-2.5 mt-3">
              <div className="flex justify-between items-center font-[family-name:var(--mono)]">
                <span className="text-[11px] font-extrabold">ORIGIN: PDX-LAB</span>
                <span className="text-[10.5px] font-extrabold text-[var(--burnt)]">
                  {delivery === 'express' ? 'ROUTE: AERO AIR · 18H' : 'ROUTE: GROUND · 72H'}
                </span>
                <span className="text-[11px] font-extrabold">DEST: NYC-01</span>
              </div>
              <svg viewBox="0 0 560 72" className="w-full h-14 block mt-1.5">
                <line x1="28" y1="54" x2="532" y2="54" stroke="var(--hairStrong)" strokeWidth="1" />
                <path
                  d="M 28 54 Q 280 -8 532 54"
                  fill="none"
                  strokeDasharray="6 5"
                  className={
                    delivery === 'express'
                      ? 'stroke-[var(--tip)] stroke-[3] animate-[dashFlow_0.75s_linear_infinite]'
                      : 'stroke-[var(--burnt)] stroke-[2.2] animate-[dashFlow_1.6s_linear_infinite]'
                  }
                />
                <circle cx="28" cy="54" r="5" fill="var(--esp)" stroke="#fff" strokeWidth="2" />
                <circle cx="532" cy="54" r="5" fill="var(--burnt)" stroke="#fff" strokeWidth="2" />
                <circle cx="280" cy="23" r="4.5" fill="var(--gold)" />
              </svg>
            </div>
          </div>

          {/* 02 Shipping Details */}
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.12em] text-[var(--sub)] mb-2.5">
              02 · SHIPPING DETAILS
            </div>

            <div className="grid grid-cols-2 small:grid-cols-1 gap-3 py-3.5 border-t border-b border-[var(--hairStrong)]">
              <div>
                <label className="block font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.1em] text-[var(--sub)] mb-1">
                  FULL NAME
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={customerName}
                  onChange={(e) => onUpdateAddress(e.target.value, customerAddress)}
                  className="w-full py-2.5 px-3.5 rounded-[10px] border border-[var(--hairStrong)] bg-white/45 dark-theme:bg-white/10 text-[var(--ink)] font-[inherit] text-sm font-bold outline-none focus:border-[var(--burnt)]"
                />
              </div>
              <div>
                <label className="block font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.1em] text-[var(--sub)] mb-1">
                  SHIPPING ADDRESS
                </label>
                <input
                  type="text"
                  required
                  placeholder="Street, Apt, City, Postal Code"
                  value={customerAddress}
                  onChange={(e) => onUpdateAddress(customerName, e.target.value)}
                  className="w-full py-2.5 px-3.5 rounded-[10px] border border-[var(--hairStrong)] bg-white/45 dark-theme:bg-white/10 text-[var(--ink)] font-[inherit] text-sm font-bold outline-none focus:border-[var(--burnt)]"
                />
              </div>
            </div>
          </div>

          {/* 03 Metallic Gold Member Payment Card */}
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.12em] text-[var(--sub)] mb-2.5">
              03 · ENCRYPTED PAYMENT RAIL
            </div>
            <div className="relative overflow-hidden rounded-[18px] py-[22px] px-6 bg-[linear-gradient(135deg,#2b1a10_0%,#4d2e1b_42%,#1d120c_100%)] text-[#f6d38b] border border-[#f6d38b]/38 shadow-[0_18px_40px_rgba(0,0,0,0.28)] before:content-[''] before:absolute before:top-[-40%] before:left-[-60%] before:w-[70%] before:h-[180%] before:bg-[linear-gradient(110deg,transparent_20%,rgba(255,245,214,0.22)_50%,transparent_80%)] before:animate-[cardSheen_4.5s_ease-in-out_infinite] before:pointer-events-none">
              <div className="flex justify-between items-center">
                <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.14em]">
                  AERO GOLD MEMBER PASS
                </span>
                <span className="font-[family-name:var(--mono)] text-xs font-extrabold">TIER IV</span>
              </div>
              <div className="font-[family-name:var(--mono)] text-[21px] font-extrabold tracking-[0.14em] mt-[18px] mb-1.5">
                {payRail}
              </div>
              <div className="flex justify-between items-center text-xs opacity-86 font-[family-name:var(--mono)]">
                <span>{customerName.toUpperCase()}</span>
                <span>EXP 09/29</span>
              </div>
              <div className="flex gap-2 flex-wrap mt-3.5">
                {PAY_RAILS.map((r) => {
                  const isAct = payRail === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectPayRail(r.id)}
                      className={`border font-[family-name:var(--mono)] text-[10.5px] font-bold py-1.5 px-[11px] rounded-full cursor-pointer ${
                        isAct
                          ? 'bg-[#f6d38b] text-[#1d120c] border-[#f6d38b]'
                          : 'border-[#f6d38b]/35 bg-white/6 text-[#f6d38b]'
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Perforated Receipt Pass */}
        <div className="relative border-t-2 border-b-2 border-[var(--ink)] py-6">
          <div className="flex justify-between items-baseline">
            <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold tracking-[0.14em] text-[var(--sub)]">
              ORDER SUMMARY
            </span>
            <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold">
              {bag.reduce((s, i) => s + i.qty, 0)} ITEM(S)
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {bag.map((item) => {
              const p = products.find((x) => x.num === item.num);
              if (!p) return null;
              return (
                <div
                  key={`${item.num}-${item.size}`}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[var(--disc)] border-2 border-white flex items-center justify-center shrink-0">
                      <div className="w-[82%]">
                        <FitImage product={p} width={p.w === 3504 ? 1600 : 420} />
                      </div>
                    </div>
                    <div>
                      <div className="text-[15px] font-extrabold">
                        {p.model} × {item.qty}
                      </div>
                      <div className="font-[family-name:var(--mono)] text-[10.5px] text-[var(--sub)]">
                        {p.name.toUpperCase()} · US {item.size}
                      </div>
                    </div>
                  </div>
                  <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] font-extrabold">
                    ${p.price * item.qty}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="relative border-t-[1.5px] border-dashed border-[var(--hairStrong)] my-[18px] before:content-[''] before:absolute before:-top-1.5 before:-left-1.5 before:w-2.5 before:h-2.5 before:rounded-full before:border before:border-[var(--hairStrong)] before:bg-[var(--bgB)] after:content-[''] after:absolute after:-top-1.5 after:-right-1.5 after:w-2.5 after:h-2.5 after:rounded-full after:border after:border-[var(--hairStrong)] after:bg-[var(--bgB)]" />

          <div className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--sub)] font-semibold">Subtotal</span>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums]">
                ${sub}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--sub)] font-semibold">
                Promo {appliedPromo ? `(${appliedPromo.code})` : ''}
              </span>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[var(--burnt)]">
                -${disc}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--sub)] font-semibold">Dispatch Telemetry</span>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums]">
                {shipCost === 0 ? 'FREE' : `$${shipCost}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--sub)] font-semibold">Gold Points Earned</span>
              <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[var(--burnt)] font-extrabold">
                +{pts} PTS
              </span>
            </div>
          </div>

          <div className="relative border-t-[1.5px] border-dashed border-[var(--hairStrong)] my-[18px] before:content-[''] before:absolute before:-top-1.5 before:-left-1.5 before:w-2.5 before:h-2.5 before:rounded-full before:border before:border-[var(--hairStrong)] before:bg-[var(--bgB)] after:content-[''] after:absolute after:-top-1.5 after:-right-1.5 after:w-2.5 after:h-2.5 after:rounded-full after:border after:border-[var(--hairStrong)] after:bg-[var(--bgB)]" />

          <div className="flex justify-between items-baseline mb-5">
            <span className="font-[family-name:var(--mono)] text-[13px] font-extrabold tracking-[0.1em]">
              TOTAL DUE
            </span>
            <span className="text-4xl font-black tracking-[-0.04em] [font-variant-numeric:tabular-nums]">
              ${total}
            </span>
          </div>

          {orderError && (
            <div className="mb-3 py-2 px-3 rounded-xl bg-red-500/15 border border-red-500/35 font-[family-name:var(--mono)] text-[11px] font-bold text-red-700 dark-theme:text-red-300">
              {orderError}
            </div>
          )}

          <button
            type="button"
            disabled={submitting || bag.length === 0 || !customerName.trim() || !customerAddress.trim()}
            onClick={onAuthorizePay}
            className="w-full border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-base font-extrabold py-4 px-6 cursor-pointer shadow-[0_12px_28px_color-mix(in_srgb,var(--sh)_28%,transparent)] transition-transform duration-300 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'AUTHORIZING...' : `PLACE ORDER · $${total}`}
          </button>

          <div className="mt-4 pt-3 border-t border-[var(--hair)] flex items-center justify-between gap-3">
            <div
              aria-hidden="true"
              className="flex-1 h-[22px] opacity-72 bg-[repeating-linear-gradient(90deg,var(--ink)_0_2px,transparent_2px_5px,var(--ink)_5px_6px,transparent_6px_9px,var(--ink)_9px_13px,transparent_13px_16px)]"
            />
            <span className="font-[family-name:var(--mono)] text-[10px] font-extrabold tracking-[0.1em] text-[var(--sub)]">
              AD-94820-PASS
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
