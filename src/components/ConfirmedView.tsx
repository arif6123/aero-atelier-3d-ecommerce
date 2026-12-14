import {type Product} from '../data/shoes';
import {FitImage} from './FitImage';
import type {BagItem} from './VaultDrawer';

interface ConfirmedViewProps {
  active: boolean;
  products: readonly Product[];
  authorizing: boolean;
  orderNumber: string;
  bag: BagItem[];
  delivery: 'standard' | 'express';
  customerName: string;
  earnedPoints: number;
  onReturnHero: () => void;
  onExploreArchive: () => void;
}

const TELEMETRY_NODES = [
  {title: '01 · CONFIRMED', sub: 'PASS LOCKED', done: true},
  {title: '02 · QC INSPECT', sub: 'PDX ATELIER', done: true},
  {title: '03 · AIR TRANSIT', sub: 'QUEUED', done: false},
  {title: '04 · DELIVERED', sub: 'NYC-01', done: false},
] as const;

export function ConfirmedView({
  active,
  products,
  authorizing,
  orderNumber,
  bag,
  delivery,
  customerName,
  earnedPoints,
  onReturnHero,
  onExploreArchive,
}: ConfirmedViewProps) {
  return (
    <section
      id="view-confirmed"
      aria-label="Order Confirmed"
      className={`fixed inset-0 z-10 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] transition-[opacity,transform] duration-520 ease-[cubic-bezier(.22,1,.36,1)] ${
        active
          ? 'opacity-100 pointer-events-auto translate-y-0'
          : 'opacity-0 pointer-events-none translate-y-[14px]'
      }`}
    >
      <div className="max-w-[1020px] mx-auto pt-[calc(108*var(--u))] px-10 pb-16 flex flex-col items-center text-center small:pt-20 small:px-[18px] small:pb-16">
        {authorizing ? (
          <div className="flex flex-col items-center gap-4 py-[72px]">
            <div className="font-[family-name:var(--mono)] text-[13px] font-extrabold tracking-[0.16em]">
              AUTHORIZING ENCRYPTED PASS...
            </div>
            <div className="w-[320px] h-1.5 rounded-full bg-[var(--hair)] overflow-hidden">
              <div className="w-[45%] h-full bg-[var(--burnt)] rounded-full animate-[scanSlide_0.85s_ease-in-out_infinite_alternate]" />
            </div>
            <div className="font-[family-name:var(--mono)] text-[11px] text-[var(--sub)]">
              VERIFYING COLLECTOR SERIAL · LOCKING VAULT INVENTORY
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center">
            <div className="relative w-[104px] h-[116px] grid place-items-center mb-[18px]">
              <div className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--tip)_46%,transparent),transparent_70%)] animate-[pulseAura_2.4s_ease-in-out_infinite]" />
              <svg viewBox="0 0 100 112" className="w-full h-full relative z-1">
                <path
                  d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
                  fill="var(--esp)"
                  stroke="var(--gold)"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <polyline
                  points="32,58 45,71 70,41"
                  fill="none"
                  stroke="var(--gold)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.18em] text-[var(--burnt)]">
              DROP SECURED · TELEMETRY ACTIVE
            </div>
            <h1 className="my-2 text-[clamp(38px,5vw,66px)] font-black tracking-[-0.05em] leading-[0.96]">
              ORDER #{orderNumber}
            </h1>
            <p className="m-0 text-base font-semibold text-[var(--sub)]">
              Dispatched via {delivery === 'express' ? 'Aero Air Express' : 'Standard Courier'} to{' '}
              {customerName}
            </p>

            <div className="mt-4 inline-flex items-center gap-2.5 bg-[var(--esp)] text-[var(--gold)] py-2 px-[18px] rounded-full font-extrabold font-[family-name:var(--mono)]">
              +{earnedPoints} GOLD POINTS CREDITED
            </div>

            {/* 4-Node Telemetry Bar */}
            <div className="relative grid grid-cols-4 small:grid-cols-2 gap-3 w-full my-7 py-[22px] border-t border-b border-[var(--hairStrong)] before:content-[''] before:absolute before:left-[12.5%] before:right-[12.5%] before:top-[29px] before:h-[2px] before:bg-[var(--hairStrong)] before:z-0 small:before:hidden after:content-[''] after:absolute after:left-[12.5%] after:w-1/4 after:top-[29px] after:h-[2px] after:bg-[var(--esp)] dark-theme:after:bg-[var(--gold)] after:z-0 small:after:hidden">
              {TELEMETRY_NODES.map((node) => (
                <div key={node.title} className="relative z-1 flex flex-col items-center gap-2">
                  <div
                    className={`w-3.5 h-3.5 rounded-full border-2 ${
                      node.done
                        ? 'bg-[var(--esp)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:border-[var(--gold)] shadow-[0_0_0_4px_color-mix(in_srgb,var(--tip)_35%,transparent)]'
                        : 'border-[var(--hairStrong)] bg-[var(--bgB)]'
                    }`}
                  />
                  <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold">
                    {node.title}
                  </span>
                  <span className="font-[family-name:var(--mono)] text-[10px] text-[var(--sub)]">
                    {node.sub}
                  </span>
                </div>
              ))}
            </div>

            {/* Itemized Collector Pass Rows */}
            <div className="w-full grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4 text-left mb-7">
              {bag.map((item, i) => {
                const p = products.find((x) => x.num === item.num);
                if (!p) return null;
                return (
                  <div
                    key={`${item.num}-${item.size}`}
                    className="flex items-center gap-3.5 py-3.5 border-t border-b border-[var(--hairStrong)]"
                  >
                    <div className="w-[58px] h-[58px] rounded-full bg-[var(--disc)] border-2 border-white flex items-center justify-center shrink-0">
                      <div className="w-[82%]">
                        <FitImage product={p} width={p.w === 3504 ? 1600 : 420} />
                      </div>
                    </div>
                    <div>
                      <div className="font-[family-name:var(--mono)] text-[10px] font-extrabold text-[var(--sub)]">
                        PASS #{orderNumber}-0{i + 1}
                      </div>
                      <div className="text-base font-extrabold">
                        {p.model} × {item.qty}
                      </div>
                      <div className="font-[family-name:var(--mono)] text-[11px] text-[var(--sub)]">
                        {p.name.toUpperCase()} · US {item.size} · ${p.price * item.qty}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 flex-wrap justify-center">
              <button
                type="button"
                onClick={onReturnHero}
                className="border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[15px] font-extrabold py-[13px] px-[22px] cursor-pointer shadow-[0_12px_28px_color-mix(in_srgb,var(--sh)_28%,transparent)]"
              >
                RETURN TO HERO STAGE
              </button>
              <button
                type="button"
                onClick={onExploreArchive}
                className="border border-[var(--hairStrong)] rounded-full bg-transparent text-[var(--ink)] font-[inherit] text-sm font-bold py-[13px] px-[18px] cursor-pointer hover:bg-[color-mix(in_srgb,#fff_30%,transparent)]"
              >
                EXPLORE ARCHIVE [{products.length}]
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
