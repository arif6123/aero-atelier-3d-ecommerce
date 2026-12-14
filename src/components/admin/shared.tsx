import {useEffect, useRef, useState, type CSSProperties} from 'react';
import type {HeroLayout, OrderRecord, OrderStatus, ThemeRecord} from '../../api/client';
import type {FootwearCategory, ProductGender} from '../../data/shoes';

const DEFAULT_ADMIN_VARS: Record<string, string> = {
  '--adm-bg': '#0B0C0E',
  '--adm-sidebar': '#15181E',
  '--adm-card': '#14161A',
  '--adm-input': '#0D0F12',
  '--adm-border': 'rgba(255,255,255,0.09)',
  '--adm-border-subtle': 'rgba(255,255,255,0.05)',
  '--adm-ink': '#F4F4F5',
  '--adm-muted': '#A1A1AA',
  '--adm-subtle': '#71717A',
  '--adm-accent': '#F6A35C',
  '--adm-accent-ink': '#17120D',
  '--adm-accent-soft': 'rgba(246,163,92,0.14)',
  '--adm-hover': 'rgba(255,255,255,0.04)',
  '--adm-surface-alt': 'rgba(255,255,255,0.03)',
  '--adm-bar-1': '#F6A35C',
  '--adm-bar-2': '#C9854B',
  '--adm-bar-3': '#8B5D38',
  '--adm-bar-4': '#3E4756',
};

const ADMIN_THEME_NAME_KEY = 'aero_admin_db_theme';

export function getSavedAdminThemeName(): string | null {
  try {
    return localStorage.getItem(ADMIN_THEME_NAME_KEY);
  } catch {
    return null;
  }
}

export function saveAdminThemeName(name: string | null) {
  try {
    if (name) localStorage.setItem(ADMIN_THEME_NAME_KEY, name);
    else localStorage.removeItem(ADMIN_THEME_NAME_KEY);
  } catch {
    // ignore
  }
}

/** Derives complete, high-contrast Admin Studio CSS variables from any database ThemeRecord */
export function buildAdminThemeStyle(theme?: ThemeRecord | null): CSSProperties {
  if (!theme) return DEFAULT_ADMIN_VARS as CSSProperties;

  if (theme.dark) {
    return {
      '--adm-bg': theme.bgDeep,
      '--adm-sidebar': theme.bgA,
      '--adm-card': `color-mix(in srgb, ${theme.bgA} 52%, ${theme.bgDeep})`,
      '--adm-input': `color-mix(in srgb, ${theme.bgDeep} 82%, #000000)`,
      '--adm-border': `color-mix(in srgb, ${theme.ink} 14%, transparent)`,
      '--adm-border-subtle': `color-mix(in srgb, ${theme.ink} 8%, transparent)`,
      '--adm-ink': theme.ink,
      '--adm-muted': theme.sub,
      '--adm-subtle': `color-mix(in srgb, ${theme.sub} 75%, ${theme.bgDeep})`,
      '--adm-accent': theme.gold,
      '--adm-accent-ink': theme.esp,
      '--adm-accent-soft': `color-mix(in srgb, ${theme.gold} 16%, transparent)`,
      '--adm-hover': `color-mix(in srgb, ${theme.ink} 6%, transparent)`,
      '--adm-surface-alt': `color-mix(in srgb, ${theme.ink} 4%, transparent)`,
      '--adm-bar-1': theme.gold,
      '--adm-bar-2': theme.tip,
      '--adm-bar-3': theme.burnt,
      '--adm-bar-4': theme.bgB,
    } as CSSProperties;
  }

  return {
    '--adm-bg': `color-mix(in srgb, ${theme.bgB} 52%, #ffffff)`,
    '--adm-sidebar': `color-mix(in srgb, ${theme.bgA} 34%, ${theme.bgB})`,
    '--adm-card': `color-mix(in srgb, ${theme.pale} 45%, #ffffff)`,
    '--adm-input': `color-mix(in srgb, ${theme.bgB} 38%, #ffffff)`,
    '--adm-border': `color-mix(in srgb, ${theme.ink} 13%, transparent)`,
    '--adm-border-subtle': `color-mix(in srgb, ${theme.ink} 7%, transparent)`,
    '--adm-ink': theme.ink,
    '--adm-muted': theme.sub,
    '--adm-subtle': `color-mix(in srgb, ${theme.sub} 78%, transparent)`,
    '--adm-accent': theme.burnt,
    '--adm-accent-ink': '#ffffff',
    '--adm-accent-soft': `color-mix(in srgb, ${theme.burnt} 13%, transparent)`,
    '--adm-hover': `color-mix(in srgb, ${theme.ink} 5%, transparent)`,
    '--adm-surface-alt': `color-mix(in srgb, ${theme.ink} 3.5%, transparent)`,
    '--adm-bar-1': theme.burnt,
    '--adm-bar-2': theme.tip,
    '--adm-bar-3': theme.bgA,
    '--adm-bar-4': theme.esp,
  } as CSSProperties;
}

export const CATEGORIES: FootwearCategory[] = [
  'Sneakers',
  'Running',
  'Boots',
  'Loafers',
  'Sandals',
  'Formal',
];

export const GENDERS: ProductGender[] = ['men', 'women', 'unisex'];

export const ORDER_STATUSES: OrderStatus[] = [
  'CONFIRMED',
  'QC_INSPECT',
  'AIR_TRANSIT',
  'DELIVERED',
  'CANCELLED',
];

export const STATUS_STYLE: Record<OrderStatus, string> = {
  CONFIRMED: 'bg-zinc-500/15 text-[var(--adm-muted)] border-zinc-500/30',
  QC_INSPECT: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
  AIR_TRANSIT: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
  DELIVERED: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  CANCELLED: 'bg-red-500/15 text-red-500 border-red-500/30',
};

export const HERO_LAYOUT_CARDS: ReadonlyArray<{
  id: HeroLayout;
  title: string;
  tag: string;
  desc: string;
}> = [
  {
    id: 'editorial',
    title: 'Editorial Telemetry',
    tag: 'DEFAULT',
    desc: 'Centered floating pill navbar + top-left Member Points + top-right Hex Spec Panel + keyboard keycap footer (X / 360 / Y / B).',
  },
  {
    id: 'minimal',
    title: 'Minimal Flagship (Concept A)',
    tag: 'ULTRA CLEAN',
    desc: 'Uncluttered flagship canvas with single floating pill navbar, zero corner panels, and a sleek full-width frosted bottom bar.',
  },
  {
    id: 'spatial',
    title: 'Spatial Studio (Concept C)',
    tag: '3D STUDIO',
    desc: 'Split three-zone frosted top capsules (Brand · Featured/Archive/3D Studio · Heart/Bag) paired with floating glass bottom pills.',
  },
];

export const DEFAULT_THEME_FORM = {
  name: '',
  bgA: '#3B4252',
  bgB: '#D8DEE9',
  bgDeep: '#2E3440',
  glow: '#ECEFF4',
  ink: '#1E2430',
  sub: '#4C566A',
  esp: '#2E3440',
  gold: '#EBCB8B',
  burnt: '#BF616A',
  tip: '#D08770',
  pale: '#E5E9F0',
  sh: '#1B1F27',
  disc: '#ECEFF4',
  keyInk: '#2E3440',
  hexS: '#2E3440',
  dark: false,
};

export const ADMIN_UI = {
  card: 'rounded-2xl bg-[var(--adm-card)] border border-[var(--adm-border)] p-5 transition-colors duration-300',
  input:
    'w-full py-2 px-3 rounded-xl border border-[var(--adm-border)] bg-[var(--adm-input)] text-[var(--adm-ink)] placeholder:text-[var(--adm-subtle)] font-[inherit] text-[13px] font-medium outline-none focus:border-[var(--adm-accent)] transition-colors',
  btnPrimary:
    'inline-flex items-center justify-center gap-2 border-0 rounded-xl bg-[var(--adm-accent)] text-[var(--adm-accent-ink)] font-[inherit] text-[12.5px] font-bold py-2 px-4 cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-45',
  btnGhost:
    'inline-flex items-center justify-center gap-1.5 border border-[var(--adm-border)] rounded-xl bg-[var(--adm-surface-alt)] text-[var(--adm-ink)] font-[inherit] text-[12px] font-semibold py-1.5 px-3 cursor-pointer hover:bg-[var(--adm-hover)] transition-colors disabled:opacity-45',
  scrollList:
    '[scrollbar-width:thin] [scrollbar-color:var(--adm-border)_transparent]',
} as const;

/** Smooth cubic ease-out count-up animation for KPI metrics */
export function AnimatedNumber({
  value,
  prefix = '',
  suffix = '',
  duration = 620,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    const startVal = fromRef.current;
    const diff = value - startVal;
    if (diff === 0) {
      setDisplay(value);
      return;
    }
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const ease = 1 - Math.pow(1 - t, 3);
      const next = Math.round(startVal + diff * ease);
      setDisplay(next);
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        fromRef.current = value;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, duration]);

  return (
    <>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </>
  );
}

export function AeroMonogram({size = 34}: {size?: number}) {
  return (
    <div
      style={{width: size, height: size}}
      className="rounded-full border border-[var(--adm-accent)] bg-[var(--adm-accent-soft)] grid place-items-center shrink-0"
    >
      <svg viewBox="0 0 32 32" className="w-[62%] h-[62%]" fill="none">
        <path
          d="M16 4L26 26H21.8L19.4 20.5H12.6L10.2 26H6L16 4Z"
          stroke="var(--adm-accent)"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path d="M13.6 17.5H18.4" stroke="var(--adm-accent)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Concept A KPI Sparkline with soft themed area gradient and glowing terminal node */
export function KpiSparkline({id, data}: {id: string; data: readonly number[]}) {
  const w = 88;
  const h = 30;
  const pad = 4;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const span = max - min || 1;

  const coords = data.map((v, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return {x, y};
  });

  const lineD = coords.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = coords[i - 1];
    const cx = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const last = coords[coords.length - 1];
  const first = coords[0];
  const areaD = `${lineD} L ${last.x.toFixed(1)} ${h} L ${first.x.toFixed(1)} ${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-[88px] h-[30px] shrink-0 overflow-visible">
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.32" />
          <stop offset="100%" stopColor="var(--adm-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#spark-${id})`} />
      <path
        d={lineD}
        fill="none"
        stroke="var(--adm-accent)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={last.x} cy={last.y} r="4.5" fill="var(--adm-accent)" fillOpacity="0.22" />
      <circle cx={last.x} cy={last.y} r="2.2" fill="var(--adm-accent)" />
    </svg>
  );
}

/** Concept A Revenue & Order Pipeline Chart — segmented stage bar + interactive smooth bezier area graph */
export function RevenuePipelineChart({orders}: {orders: readonly OrderRecord[]}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const stages = [
    {key: 'CONFIRMED', label: 'Confirmed', barColor: 'var(--adm-bar-1)'},
    {key: 'QC_INSPECT', label: 'QC Inspect', barColor: 'var(--adm-bar-2)'},
    {key: 'AIR_TRANSIT', label: 'Air Transit', barColor: 'var(--adm-bar-3)'},
    {key: 'DELIVERED', label: 'Delivered', barColor: 'var(--adm-bar-4)'},
  ] as const;

  const sums: Record<string, number> = {
    CONFIRMED: 0,
    QC_INSPECT: 0,
    AIR_TRANSIT: 0,
    DELIVERED: 0,
  };
  for (const o of orders) {
    if (o.status in sums) sums[o.status] += o.total;
  }
  const grandTotal = Object.values(sums).reduce((a, b) => a + b, 0) || 1;

  const ordered = [...orders]
    .filter((o) => o.status !== 'CANCELLED')
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const series =
    ordered.length >= 2
      ? ordered.map((o) => ({
          label: `#${o.orderNumber}`,
          sub: o.customerName,
          value: o.total,
        }))
      : [
          {label: 'Stage 1', sub: 'Confirmed', value: sums.CONFIRMED || 180},
          {label: 'Stage 2', sub: 'QC Inspect', value: sums.QC_INSPECT || 240},
          {label: 'Stage 3', sub: 'Air Transit', value: sums.AIR_TRANSIT || 210},
          {label: 'Stage 4', sub: 'Delivered', value: sums.DELIVERED || 290},
        ];

  const W = 640;
  const H = 128;
  const padX = 14;
  const padTop = 16;
  const padBottom = 22;
  const maxVal = Math.max(...series.map((s) => s.value), 1) * 1.15;

  const pts = series.map((s, i) => {
    const x = padX + (i / Math.max(1, series.length - 1)) * (W - padX * 2);
    const y = padTop + (1 - s.value / maxVal) * (H - padTop - padBottom);
    return {...s, x, y};
  });

  const curveD = pts.reduce((acc, pt, i) => {
    if (i === 0) return `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    const prev = pts[i - 1];
    const cpX = ((prev.x + pt.x) / 2).toFixed(1);
    return `${acc} C ${cpX} ${prev.y.toFixed(1)}, ${cpX} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
  }, '');

  const areaD = `${curveD} L ${pts[pts.length - 1].x.toFixed(1)} ${(H - padBottom).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(H - padBottom).toFixed(1)} Z`;

  return (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="grid grid-cols-4 gap-3 mb-2.5">
          {stages.map((st) => (
            <div key={st.key}>
              <div className="text-[11px] font-medium text-[var(--adm-muted)]">{st.label}</div>
              <div className="mt-0.5 text-[15px] font-extrabold text-[var(--adm-ink)] font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums]">
                ${sums[st.key].toLocaleString()}
              </div>
            </div>
          ))}
        </div>

        <div className="h-2.5 rounded-full bg-[var(--adm-surface-alt)] overflow-hidden flex gap-[3px] p-[1px]">
          {stages.map((st) => {
            const pct = Math.max(6, Math.round((sums[st.key] / grandTotal) * 100));
            return (
              <div
                key={st.key}
                title={`${st.label}: $${sums[st.key].toLocaleString()}`}
                style={{width: `${pct}%`, backgroundColor: st.barColor}}
                className="h-full rounded-full transition-all duration-500"
              />
            );
          })}
        </div>
      </div>

      <div className="relative mt-4 flex-1 min-h-[128px]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="w-full h-full block overflow-visible"
        >
          <defs>
            <linearGradient id="pipelineAccentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--adm-accent)" stopOpacity="0.34" />
              <stop offset="70%" stopColor="var(--adm-accent)" stopOpacity="0.06" />
              <stop offset="100%" stopColor="var(--adm-accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0.25, 0.55, 0.85].map((frac) => {
            const gy = padTop + frac * (H - padTop - padBottom);
            return (
              <line
                key={frac}
                x1={padX}
                x2={W - padX}
                y1={gy}
                y2={gy}
                stroke="var(--adm-border-subtle)"
                strokeDasharray="3 4"
              />
            );
          })}

          <path d={areaD} fill="url(#pipelineAccentGrad)" />
          <path
            d={curveD}
            fill="none"
            stroke="var(--adm-accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {pts.map((pt, i) => {
            const isHov = hoveredIdx === i;
            return (
              <g
                key={`${pt.label}-${i}`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHov && (
                  <line
                    x1={pt.x}
                    x2={pt.x}
                    y1={padTop}
                    y2={H - padBottom}
                    stroke="var(--adm-accent)"
                    strokeOpacity="0.35"
                    strokeDasharray="2 3"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHov ? 5.5 : 3}
                  fill="var(--adm-accent)"
                  fillOpacity={isHov ? 0.25 : 0}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHov ? 3.5 : 2.2}
                  fill="var(--adm-accent)"
                  stroke="var(--adm-card)"
                  strokeWidth="1.2"
                />
                <text
                  x={pt.x}
                  y={H - 4}
                  textAnchor="middle"
                  fill={isHov ? 'var(--adm-accent)' : 'var(--adm-subtle)'}
                  fontSize="10"
                  fontFamily="var(--mono)"
                  fontWeight="600"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && pts[hoveredIdx] && (
          <div className="absolute right-2 top-0 py-1 px-2.5 rounded-lg bg-[var(--adm-input)] border border-[var(--adm-accent)]/40 text-[11px] font-[family-name:var(--mono)] pointer-events-none shadow-lg">
            <span className="text-[var(--adm-muted)]">{pts[hoveredIdx].sub} · </span>
            <span className="text-[var(--adm-accent)] font-bold">${pts[hoveredIdx].value}</span>
          </div>
        )}
      </div>
    </div>
  );
}
