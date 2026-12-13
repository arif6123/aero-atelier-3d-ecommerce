import {useEffect, useRef} from 'react';
import {type Product, type ShoeSize} from '../data/shoes';

interface SizeGuideModalProps {
  isOpen: boolean;
  product: Product;
  sizes: readonly ShoeSize[];
  selectedSize: string;
  onSelectSize: (us: string) => void;
  onClose: () => void;
}

export function SizeGuideModal({
  isOpen,
  product,
  sizes,
  selectedSize,
  onSelectSize,
  onClose,
}: SizeGuideModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const currentSizeObj = sizes.find((s) => s.us === selectedSize) ?? sizes[6] ?? sizes[0];

  useEffect(() => {
    if (isOpen) {
      closeBtnRef.current?.focus();
    }
  }, [isOpen]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sgTitle"
      aria-hidden={!isOpen}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 z-100 grid place-items-center p-5 bg-[color-mix(in_srgb,var(--sh)_36%,transparent)] backdrop-blur-[8px] transition-[opacity,visibility] duration-250 ease-in-out ${
        isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
      }`}
    >
      <div
        className={`w-[min(500px,100%)] bg-[color-mix(in_srgb,var(--bgB)_92%,#fff)] dark-theme:bg-[color-mix(in_srgb,var(--bgDeep)_92%,#000)] text-[var(--ink)] rounded-[22px] pt-[26px] px-[28px] pb-[24px] shadow-[0_24px_60px_color-mix(in_srgb,var(--sh)_28%,transparent)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
          isOpen ? 'translate-y-0 scale-100' : 'translate-y-3 scale-[0.97]'
        }`}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="sgTitle" className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">
              Size guide
            </h2>
            <p className="mt-0.5 mb-0 text-[13px] font-semibold text-[var(--sub)]">
              {product.model} · {product.name} · True to size
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            aria-label="Close size guide"
            onClick={onClose}
            className="w-[34px] h-[34px] rounded-full border-0 bg-white text-[var(--keyInk)] font-[inherit] text-lg font-extrabold cursor-pointer grid place-items-center shadow-[0_3px_10px_color-mix(in_srgb,var(--sh)_14%,transparent)]"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-4">
          {sizes.map((sz) => {
            const active = sz.us === selectedSize;
            return (
              <button
                key={sz.us}
                type="button"
                onClick={() => onSelectSize(sz.us)}
                className={`border-0 rounded-xl py-2.5 px-2 font-[inherit] cursor-pointer flex flex-col items-center gap-0.5 transition-[transform,background-color,color] duration-200 [font-variant-numeric:tabular-nums] ${
                  active
                    ? 'bg-[var(--esp)] text-[var(--gold)]'
                    : 'bg-white/72 text-[var(--keyInk)] hover:-translate-y-px hover:bg-white'
                }`}
              >
                <strong className="text-[15px] font-extrabold">US {sz.us}</strong>
                <span className="text-[11px] font-semibold opacity-78">
                  EU {sz.eu} · {sz.cm}cm
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 text-[12.5px] font-semibold text-[var(--sub)]">
          <span>
            Selected: US {currentSizeObj.us} / EU {currentSizeObj.eu} / {currentSizeObj.cm} cm
          </span>
          <span>Free 30-day returns</span>
        </div>
      </div>
    </div>
  );
}
