import type {CSSProperties, ReactNode} from 'react';

export function HexSymbolDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <symbol id="hexS" viewBox="0 0 100 112">
          <path
            d="M50 5 L93 30 L93 82 L50 107 L7 82 L7 30 Z"
            fill="#fff"
            stroke="var(--hexS)"
            strokeWidth="8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </symbol>
      </defs>
    </svg>
  );
}

interface HexBadgeProps {
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function HexBadge({className = '', innerClassName = '', style, children}: HexBadgeProps) {
  return (
    <div
      className={`relative grid place-items-center shrink-0 text-[var(--keyInk)] ${className}`}
      style={style}
    >
      <svg
        className="absolute inset-0 w-full h-full overflow-visible [filter:drop-shadow(0_calc(2.5*var(--u))_0_color-mix(in_srgb,var(--tip)_55%,transparent))]"
        viewBox="0 0 100 112"
        aria-hidden="true"
      >
        <use href="#hexS" />
      </svg>
      <div className={`relative z-1 grid place-items-center w-full h-full ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}
