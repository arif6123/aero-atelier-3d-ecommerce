import {useEffect, useRef, useState, type RefObject} from 'react';
import type {HeroLayout} from '../api/client';
import {
  resolveAssetUrl,
  START_IDX,
  type FootwearCategory,
  type Product,
  type ThemePalette,
} from '../data/shoes';
import {FitImage} from './FitImage';
import {HexBadge} from './HexBadge';
import {Shoe3DViewer} from './Shoe3DViewer';

export function WordSpans({modelName, isGiant = false}: {modelName: string; isGiant?: boolean}) {
  const parts = modelName.split(' ');
  return (
    <>
      {parts.map((word, wi) => (
        <span key={`${wi}-${word}`} className="contents">
          {wi > 0 && <span className="inline-block w-[1.0em] shrink-0" />}
          <span
            className={
              isGiant
                ? 'inline-flex overflow-hidden px-[0.02em] pb-[0.06em] -mb-[0.06em]'
                : 'inline-flex'
            }
          >
            {Array.from(word).map((ch, ci) => (
              <span
                key={`${ci}-${ch}`}
                className={
                  isGiant
                    ? 'ch inline-block will-change-transform group-data-[pre=true]/hero:translate-y-[105%]'
                    : 'inline-block'
                }
              >
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </>
  );
}

interface HeroViewProps {
  active: boolean;
  heroLayout: HeroLayout;
  products: readonly Product[];
  themes: Record<string, ThemePalette>;
  maxBoxAr: number;
  isPreIntro: boolean;
  activeIdx: number;
  leavingIdx: number | null;
  giantModel: string;
  points: number;
  isSaved: boolean;
  bagCount: number;
  bagSubtotal: number;
  stageRef: RefObject<HTMLElement | null>;
  headerRef: RefObject<HTMLDivElement | null>;
  specPanelRef: RefObject<HTMLElement | null>;
  giantRef: RefObject<HTMLDivElement | null>;
  shadowRef: RefObject<HTMLDivElement | null>;
  shoeWrapRef: RefObject<HTMLDivElement | null>;
  shoeFloatRef: RefObject<HTMLDivElement | null>;
  silStripRef: RefObject<HTMLDivElement | null>;
  prevBtnRef: RefObject<HTMLButtonElement | null>;
  nextBtnRef: RefObject<HTMLButtonElement | null>;
  railRef: RefObject<HTMLDivElement | null>;
  trackRef: RefObject<HTMLDivElement | null>;
  pillRef: RefObject<HTMLDivElement | null>;
  descRef: RefObject<HTMLParagraphElement | null>;
  shipRef: RefObject<HTMLDivElement | null>;
  yKeyRef: RefObject<HTMLSpanElement | null>;
  bKeyRef: RefObject<HTMLSpanElement | null>;
  setShoeLayerRef: (index: number) => (el: HTMLDivElement | null) => void;
  setThumbRef: (index: number) => (el: HTMLButtonElement | null) => void;
  setInitialShoeImgRef: (el: HTMLImageElement | null) => void;
  setInitialThumbImgRef: (index: number) => (el: HTMLImageElement | null) => void;
  onSelectThumb: (idx: number) => void;
  onStep: (dir: number) => void;
  onJumpCategory: (cat: FootwearCategory) => void;
  onOpenArchive: () => void;
  onOpenSizeGuide: () => void;
  onInspect: () => void;
  onToggleWishlist: () => void;
  onAddToBag: () => void;
  onInteractionStart?: () => void;
}

const JUMP_CATS: readonly FootwearCategory[] = ['Sneakers', 'Boots', 'Loafers', 'Sandals', 'Formal'];

const actBtnCls =
  'px z-5 inline-flex items-center gap-[calc(11*var(--u))] font-[inherit] text-[calc(17*var(--u))] font-semibold text-[var(--ink)] bg-transparent border-0 p-0 cursor-pointer whitespace-nowrap group/act small:relative small:left-auto small:right-auto small:bottom-auto small:transform-none small:text-[calc(13*var(--u))] small:gap-[calc(7*var(--u))] group-data-[pre=true]/hero:opacity-0';

const keycapCls =
  'relative grid place-items-center rounded-full bg-white text-[var(--keyInk)] font-extrabold leading-none shrink-0 shadow-[0_calc(3*var(--u))_calc(10*var(--u))_color-mix(in_srgb,var(--sh)_16%,transparent)] transition-[transform,background-color,color] duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover/act:scale-110 w-[calc(36*var(--u))] h-[calc(36*var(--u))] small:w-[calc(28*var(--u))] small:h-[calc(28*var(--u))] small:text-[calc(12.5*var(--u))]';

export function HeroView({
  active,
  heroLayout,
  products,
  themes,
  maxBoxAr,
  isPreIntro,
  activeIdx,
  leavingIdx,
  giantModel,
  points,
  isSaved,
  bagCount,
  bagSubtotal,
  stageRef,
  headerRef,
  specPanelRef,
  giantRef,
  shadowRef,
  shoeWrapRef,
  shoeFloatRef,
  silStripRef,
  prevBtnRef,
  nextBtnRef,
  railRef,
  trackRef,
  pillRef,
  descRef,
  shipRef,
  yKeyRef,
  bKeyRef,
  setShoeLayerRef,
  setThumbRef,
  setInitialShoeImgRef,
  setInitialThumbImgRef,
  onSelectThumb,
  onStep,
  onJumpCategory,
  onOpenArchive,
  onOpenSizeGuide,
  onInspect,
  onToggleWishlist,
  onAddToBag,
  onInteractionStart,
}: HeroViewProps) {
  const p: Product = products[activeIdx] ?? products[0];
  const activeTheme = themes[p?.name] ?? Object.values(themes)[0];
  const resolvedGlb = p?.modelGlb ? resolveAssetUrl(p.modelGlb) : '';
  const has3D = Boolean(resolvedGlb);
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({x: 0, y: 0, yaw: 0, pitch: 0});
  const dragDeltaRef = useRef({yaw: 0, pitch: 0});
  const prevIdxRef = useRef(activeIdx);
  const [transitionDir, setTransitionDir] = useState(1);

  useEffect(() => {
    if (activeIdx !== prevIdxRef.current) {
      setTransitionDir(activeIdx > prevIdxRef.current ? 1 : -1);
      prevIdxRef.current = activeIdx;
    }
    dragDeltaRef.current = {yaw: 0, pitch: 0};
    isDraggingRef.current = false;
  }, [activeIdx, active]);

  const freeShip = bagSubtotal >= 150;
  const pct = bagCount === 0 ? 6 : Math.min(100, Math.round((bagSubtotal / 150) * 100));

  return (
    <main
      ref={stageRef}
      id="view-hero"
      data-pre={isPreIntro ? 'true' : undefined}
      aria-label="Kinetic Hero Stage"
      className={`group/hero fixed inset-0 z-10 transition-[opacity,transform] duration-520 ease-[cubic-bezier(.22,1,.36,1)] small:overflow-y-auto small:overflow-x-hidden small:grid small:grid-cols-[minmax(0,1fr)] small:auto-rows-auto small:content-start small:gap-y-[calc(10*var(--u))] small:pt-[calc(64*var(--u))] small:px-[calc(18*var(--u))] small:pb-[calc(28*var(--u))] ${
        active
          ? 'opacity-100 pointer-events-auto translate-y-0'
          : 'opacity-0 pointer-events-none translate-y-[14px]'
      }`}
    >
      {/* Top-Left Member Hex Header & Top-Right Spec Panel (Editorial Telemetry preset only) */}
      {heroLayout === 'editorial' && (
        <>
          <div
            ref={headerRef}
        data-d="8"
        className="px absolute left-[calc(44*var(--u))] top-[calc(22*var(--u))] z-5 flex items-center gap-[calc(12*var(--u))] small:relative small:left-auto small:top-auto small:w-full small:gap-[calc(10*var(--u))] group-data-[pre=true]/hero:opacity-0"
      >
        <HexBadge className="w-[calc(70*var(--u))] h-[calc(78*var(--u))] small:w-[calc(50*var(--u))] small:h-[calc(56*var(--u))]">
          <div className="w-[62%] mt-[calc(2*var(--u))]">
            <FitImage product={p} width={p.w === 3504 ? 1600 : 420} />
          </div>
        </HexBadge>
        <div className="flex flex-col">
          <span className="text-[calc(16*var(--u))] font-semibold leading-[1.1] tracking-[-0.01em] text-[var(--ink)] whitespace-nowrap small:text-[calc(13*var(--u))]">
            Member points
          </span>
          <span className="text-[calc(22*var(--u))] font-extrabold leading-[1.12] text-[var(--ink)] [font-variant-numeric:tabular-nums] small:text-[calc(18*var(--u))]">
            {points.toLocaleString('en-US')}
          </span>
        </div>
        <span className="ml-[calc(12*var(--u))] mt-[calc(14*var(--u))] bg-[var(--esp)] text-[var(--gold)] text-[calc(14*var(--u))] font-extrabold tracking-[0.03em] leading-none py-[calc(5*var(--u))] px-[calc(12*var(--u))] rounded-[calc(9*var(--u))] shadow-[0_calc(2.5*var(--u))_0_color-mix(in_srgb,var(--tip)_60%,transparent)] small:ml-auto small:mt-0 small:text-[calc(12*var(--u))]">
          GOLD
        </span>
      </div>

      {/* Top-Right Specifications Panel */}
      <aside
        ref={specPanelRef}
        data-d="8"
        aria-label="Silhouette specifications"
        className="px absolute right-[calc(52*var(--u))] top-[calc(26*var(--u))] z-5 flex flex-col items-end small:relative small:right-auto small:top-auto small:items-start small:w-full group-data-[pre=true]/hero:opacity-0"
      >
        <div className="text-[calc(36*var(--u))] font-black tracking-[-0.01em] leading-none text-[var(--pale)] whitespace-nowrap small:text-[calc(20*var(--u))]">
          {p.cat.toUpperCase()}
        </div>

        <div className="mt-[calc(22*var(--u))] w-[calc(276*var(--u))] flex flex-col gap-0 small:w-full small:mt-[calc(8*var(--u))] small:grid small:grid-cols-2 small:gap-y-[calc(8*var(--u))] small:gap-x-[calc(10*var(--u))]">
          <div className="flex items-center gap-[calc(14*var(--u))] pl-0 mb-[calc(2*var(--u))] small:col-span-full small:gap-[calc(8*var(--u))] small:min-w-0">
            <HexBadge
              className="w-[calc(62*var(--u))] h-[calc(69*var(--u))] small:w-[calc(46*var(--u))] small:h-[calc(51*var(--u))]"
              innerClassName="text-[calc(18.5*var(--u))] font-extrabold [font-variant-numeric:tabular-nums]"
            >
              {p.num}
            </HexBadge>
            <div className="flex flex-col min-w-0">
              <div className="text-[calc(24*var(--u))] font-bold tracking-[-0.01em] leading-[1.1] text-[var(--ink)] whitespace-nowrap small:text-[calc(19*var(--u))] small:whitespace-normal">
                {p.model}
              </div>
              <div className="mt-[calc(3*var(--u))] text-[calc(11.5*var(--u))] font-semibold tracking-[0.15em] leading-[1.15] text-[var(--sub)] uppercase whitespace-nowrap small:text-[calc(10*var(--u))] small:whitespace-normal">
                {p.cat.toUpperCase()} · {p.name.toUpperCase()}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[calc(14*var(--u))] pl-[calc(26*var(--u))] small:pl-0 small:gap-[calc(8*var(--u))] small:min-w-0">
            <HexBadge className="w-[calc(54*var(--u))] h-[calc(60*var(--u))] small:w-[calc(40*var(--u))] small:h-[calc(44*var(--u))]">
              <svg
                className="w-[42%] h-[42%]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6.8 18.5h10.8a4.2 4.2 0 0 0 .5-8.36A5.6 5.6 0 0 0 7.2 8.7a3.8 3.8 0 0 0-.4 9.8Z" />
              </svg>
            </HexBadge>
            <div>
              <div className="text-[calc(17*var(--u))] font-bold leading-[1.14] text-[var(--ink)] whitespace-nowrap small:text-[calc(13*var(--u))] small:whitespace-normal">
                {p.specs[0]}
              </div>
              <div className="mt-[calc(2*var(--u))] text-[calc(11.5*var(--u))] font-semibold tracking-[0.15em] text-[var(--sub)] uppercase small:text-[calc(9.5*var(--u))]">
                {p.specs[1]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[calc(14*var(--u))] pl-[calc(26*var(--u))] small:pl-0 small:gap-[calc(8*var(--u))] small:min-w-0">
            <HexBadge className="w-[calc(54*var(--u))] h-[calc(60*var(--u))] small:w-[calc(40*var(--u))] small:h-[calc(44*var(--u))]">
              <svg className="w-[42%] h-[42%]" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="4" r="1.55" />
                <circle cx="8" cy="8" r="1.55" />
                <circle cx="12" cy="8" r="1.55" />
                <circle cx="16" cy="8" r="1.55" />
                <circle cx="4" cy="12" r="1.55" />
                <circle cx="8" cy="12" r="1.55" />
                <circle cx="12" cy="12" r="1.55" />
                <circle cx="16" cy="12" r="1.55" />
                <circle cx="20" cy="12" r="1.55" />
                <circle cx="8" cy="16" r="1.55" />
                <circle cx="12" cy="16" r="1.55" />
                <circle cx="16" cy="16" r="1.55" />
                <circle cx="12" cy="20" r="1.55" />
              </svg>
            </HexBadge>
            <div>
              <div className="text-[calc(17*var(--u))] font-bold leading-[1.14] text-[var(--ink)] whitespace-nowrap small:text-[calc(13*var(--u))] small:whitespace-normal">
                {p.specs[2]}
              </div>
              <div className="mt-[calc(2*var(--u))] text-[calc(11.5*var(--u))] font-semibold tracking-[0.15em] text-[var(--sub)] uppercase small:text-[calc(9.5*var(--u))]">
                {p.specs[3]}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[calc(14*var(--u))] pl-[calc(26*var(--u))] small:pl-0 small:gap-[calc(8*var(--u))] small:min-w-0">
            <HexBadge className="w-[calc(54*var(--u))] h-[calc(60*var(--u))] small:w-[calc(40*var(--u))] small:h-[calc(44*var(--u))]">
              <svg
                className="w-[42%] h-[42%]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 19c1.5-8 6.5-13.5 14-14-0.5 7.5-6 12.5-14 14Z" />
                <path d="M5 19l7.5-7.5" />
              </svg>
            </HexBadge>
            <div>
              <div className="text-[calc(17*var(--u))] font-bold leading-[1.14] text-[var(--ink)] whitespace-nowrap small:text-[calc(13*var(--u))] small:whitespace-normal">
                {p.specs[4]}
              </div>
              <div className="mt-[calc(2*var(--u))] text-[calc(11.5*var(--u))] font-semibold tracking-[0.15em] text-[var(--sub)] uppercase small:text-[calc(9.5*var(--u))]">
                {p.specs[5]}
              </div>
            </div>
          </div>
            </div>
          </aside>
        </>
      )}

      {/* Giant Masked Model Title + Shadow + Floating 3D Shoe */}
      <div className="contents small:block small:relative small:w-full small:h-[calc(295*var(--u))] small:overflow-hidden">
        <div
          ref={giantRef}
          data-d="14"
          aria-hidden="true"
          className="px absolute left-[calc(50%-20*var(--u))] top-[calc(50%-82*var(--u))] [transform:translate(-50%,-50%)] z-1 text-[calc(175*var(--u)*var(--gk))] font-black tracking-[-0.05em] leading-none text-white whitespace-nowrap flex items-center pointer-events-none small:left-1/2 small:top-[44%] small:text-[calc(74*var(--u)*var(--gk))]"
        >
          <WordSpans modelName={giantModel} isGiant />
        </div>

        <div
          ref={shadowRef}
          aria-hidden="true"
          className="absolute left-[calc(50%-20*var(--u))] top-[calc(50%+104*var(--u))] -translate-x-1/2 -translate-y-1/2 z-1 w-[calc(430*var(--u))] h-[calc(34*var(--u))] rounded-full pointer-events-none blur-[calc(3*var(--u))] will-change-[transform,opacity] bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--sh)_36%,transparent)_0%,color-mix(in_srgb,var(--sh)_12%,transparent)_60%,transparent_100%)] small:left-1/2 small:top-[88%] small:w-[calc(270*var(--u))] small:h-[calc(22*var(--u))] group-data-[pre=true]/hero:opacity-0"
        />

        <div
          ref={shoeWrapRef}
          onPointerDown={(e) => {
            if (!resolvedGlb || e.button !== 0) return;
            e.preventDefault();
            onInteractionStart?.();
            isDraggingRef.current = true;
            dragStartRef.current = {
              x: e.clientX,
              y: e.clientY,
              yaw: dragDeltaRef.current.yaw,
              pitch: dragDeltaRef.current.pitch,
            };
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
          }}
          onPointerMove={(e) => {
            if (!isDraggingRef.current) return;
            const dx = e.clientX - dragStartRef.current.x;
            const dy = e.clientY - dragStartRef.current.y;
            dragDeltaRef.current = {
              yaw: dragStartRef.current.yaw + (dx / 155) * Math.PI,
              pitch: Math.max(-0.95, Math.min(0.95, dragStartRef.current.pitch + (dy / 190) * 1.1)),
            };
          }}
          onPointerUp={(e) => {
            if (!isDraggingRef.current) return;
            isDraggingRef.current = false;
            dragDeltaRef.current = {yaw: 0, pitch: 0};
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // ignore
            }
          }}
          onPointerCancel={() => {
            isDraggingRef.current = false;
            dragDeltaRef.current = {yaw: 0, pitch: 0};
          }}
          className="absolute left-[calc(50%-25*var(--u))] top-[calc(50%-96*var(--u))] -translate-x-1/2 -translate-y-1/2 z-2 [--sw:calc(452*var(--u))] w-[var(--sw)] h-[calc(var(--sw)/var(--boxAr))] perspective-[calc(1400*var(--u))] pointer-events-auto cursor-grab active:cursor-grabbing select-none touch-none small:left-1/2 small:top-[46%] small:[--sw:calc(305*var(--u))]"
        >
          <div
            ref={shoeFloatRef}
            className="relative w-full h-full [transform-style:preserve-3d] will-change-transform"
          >
            {/* 3D-only stage when product has a GLB mesh (wide canvas prevents left/right clipping wall during slide-in & 360° rotation) */}
            {has3D ? (
              active && (
                <div className="absolute -top-[24%] -bottom-[24%] -left-[75%] -right-[75%] z-3 pointer-events-none">
                  <Shoe3DViewer
                    modelUrl={resolvedGlb}
                    baseRotY={p.modelRotY ?? 0}
                    angle={0}
                    hoverX={0}
                    hoverY={0}
                    isDraggingRef={isDraggingRef}
                    dragDeltaRef={dragDeltaRef}
                    hideLoader
                    zoomScale={0.84}
                    transitionDir={transitionDir}
                    rimColor={activeTheme?.gold}
                    underColor={activeTheme?.bgA}
                  />
                </div>
              )
            ) : (
              /* 2D fallback only for products that do not have a 3D GLB model */
              products.map((item, idx) => {
                const isVisible = idx === activeIdx || idx === leavingIdx;
                return (
                  <div
                    key={item.num}
                    ref={setShoeLayerRef(idx)}
                    className={`absolute inset-0 will-change-[transform,opacity] ${
                      isVisible ? 'opacity-100' : 'hidden pointer-events-none'
                    }`}
                  >
                    <FitImage
                      product={item}
                      width={item.w === 3504 ? 3504 : 1600}
                      targetBoxAr={maxBoxAr}
                      priority={idx === START_IDX}
                      scaleLocal
                      imgRef={idx === START_IDX ? setInitialShoeImgRef : undefined}
                    />
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Capsule Colourway Selector Rail */}
      <nav
        data-d="5"
        aria-label="Colourway selector"
        className="px absolute left-1/2 top-[calc(50%+162*var(--u))] [transform:translate(-50%,-50%)] [--vis:7] [--tw:calc(82*var(--u))] [--tg:calc(22*var(--u))] [--padX:calc(18*var(--u))] [--lift:calc(-31*var(--u))] z-3 flex items-center gap-[calc(26*var(--u))] small:relative small:left-auto small:top-auto small:[transform:none] small:justify-self-center small:mt-[calc(34*var(--u))] small:mb-[calc(28*var(--u))] small:[--vis:5] small:[--tw:calc(46*var(--u))] small:[--tg:calc(8*var(--u))] small:[--padX:calc(10*var(--u))] small:[--lift:calc(-17*var(--u))] small:gap-[calc(10*var(--u))]"
      >
        <button
          ref={prevBtnRef}
          type="button"
          aria-label="Previous footwear"
          aria-disabled={activeIdx <= 0}
          onClick={() => onStep(-1)}
          className="w-[calc(38*var(--u))] h-[calc(38*var(--u))] small:w-[calc(30*var(--u))] small:h-[calc(30*var(--u))] rounded-full bg-white border-0 p-0 cursor-pointer grid place-items-center text-[var(--keyInk)] shrink-0 shadow-[0_calc(4*var(--u))_calc(14*var(--u))_color-mix(in_srgb,var(--sh)_16%,transparent)] transition-[transform,opacity] duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] hover:not-[[aria-disabled=true]]:scale-110 aria-disabled:opacity-45 aria-disabled:cursor-default group-data-[pre=true]/hero:opacity-0"
        >
          <svg
            className="w-[42%] h-[42%]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div
          ref={railRef}
          className="w-[calc(var(--vis)*var(--tw)+(var(--vis)-1)*var(--tg)+2*var(--padX))] px-[var(--padX)] pt-[calc(64*var(--u))] pb-[calc(52*var(--u))] -mt-[calc(64*var(--u))] -mx-[var(--padX)] -mb-[calc(52*var(--u))] overflow-hidden [mask-image:linear-gradient(90deg,transparent_0,#000_var(--padX),#000_calc(100%-var(--padX)),transparent)] [-webkit-mask-image:linear-gradient(90deg,transparent_0,#000_var(--padX),#000_calc(100%-var(--padX)),transparent)]"
        >
          <div
            ref={trackRef}
            className="relative flex items-center gap-[var(--tg)] w-max transition-transform duration-900 ease-[cubic-bezier(.22,1,.36,1)] will-change-transform"
          >
            <div
              ref={pillRef}
              aria-hidden="true"
              className="absolute left-0 top-1/2 w-[calc(82*var(--u))] h-[calc(126*var(--u))] -mt-[calc(71*var(--u))] small:w-[calc(46*var(--u))] small:h-[calc(84*var(--u))] small:-mt-[calc(40*var(--u))] z-0 pointer-events-none will-change-transform group-data-[pre=true]/hero:opacity-0"
            >
              <div className="relative w-full h-full rounded-[calc(41*var(--u))] small:rounded-[calc(23*var(--u))] bg-white shadow-[0_calc(8*var(--u))_calc(22*var(--u))_color-mix(in_srgb,var(--sh)_18%,transparent)]">
                <div className="absolute left-1/2 bottom-[calc(16*var(--u))] -translate-x-1/2 w-[calc(30*var(--u))] h-[calc(30*var(--u))] small:w-[calc(20*var(--u))] small:h-[calc(20*var(--u))] small:bottom-[calc(10*var(--u))] rounded-full bg-[var(--esp)] grid place-items-center">
                  <div className="w-[calc(12*var(--u))] h-[calc(12*var(--u))] rounded-full border-[calc(3.4*var(--u))] border-[var(--gold)]" />
                </div>
              </div>
              <span className="absolute top-[calc(100%+7*var(--u))] left-1/2 -translate-x-1/2 text-[calc(18*var(--u))] small:text-[calc(12*var(--u))] font-bold leading-[1.1] text-[var(--ink)] whitespace-nowrap">
                Select
              </span>
            </div>

            {products.map((item, idx) => {
              const isAct = idx === activeIdx;
              const trackInitImg = idx === START_IDX || idx === START_IDX - 1;
              return (
                <button
                  key={item.num}
                  ref={setThumbRef(idx)}
                  type="button"
                  aria-label={`${item.model} — ${item.name}`}
                  aria-pressed={isAct}
                  onClick={() => onSelectThumb(idx)}
                  className={`group/thumb relative z-1 w-[var(--tw)] h-[var(--tw)] shrink-0 border-0 bg-transparent p-0 cursor-pointer transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] ${
                    isAct ? 'translate-y-[var(--lift)]' : ''
                  }`}
                >
                  {item.isNew && (
                    <span
                      className={`absolute left-1/2 top-[calc(-15*var(--u))] -translate-x-1/2 -translate-y-1/2 w-[calc(9*var(--u))] h-[calc(9*var(--u))] rounded-full bg-[var(--burnt)] shadow-[0_0_0_calc(3*var(--u))_rgba(255,255,255,0.75)] transition-[opacity,transform] duration-350 pointer-events-none ${
                        isAct ? 'opacity-0 scale-0' : 'scale-100'
                      }`}
                    />
                  )}
                  <div
                    className={`w-full h-full rounded-full bg-[var(--disc)] border-[calc(5*var(--u))] border-white flex items-center justify-center transition-[transform,box-shadow] duration-450 ease-[cubic-bezier(.34,1.56,.64,1)] ${
                      isAct
                        ? 'scale-[0.88] shadow-none'
                        : 'shadow-[0_calc(6*var(--u))_calc(16*var(--u))_color-mix(in_srgb,var(--sh)_16%,transparent)] group-hover/thumb:scale-[1.07]'
                    }`}
                  >
                    <div className="w-[84%]">
                      <FitImage
                        product={item}
                        width={item.w === 3504 ? 1600 : 420}
                        priority={idx === START_IDX}
                        imgRef={trackInitImg ? setInitialThumbImgRef(idx) : undefined}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button
          ref={nextBtnRef}
          type="button"
          aria-label="Next footwear"
          aria-disabled={activeIdx >= products.length - 1}
          onClick={() => onStep(1)}
          className="w-[calc(38*var(--u))] h-[calc(38*var(--u))] small:w-[calc(30*var(--u))] small:h-[calc(30*var(--u))] rounded-full bg-white border-0 p-0 cursor-pointer grid place-items-center text-[var(--keyInk)] shrink-0 shadow-[0_calc(4*var(--u))_calc(14*var(--u))_color-mix(in_srgb,var(--sh)_16%,transparent)] transition-[transform,opacity] duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] hover:not-[[aria-disabled=true]]:scale-110 aria-disabled:opacity-45 aria-disabled:cursor-default group-data-[pre=true]/hero:opacity-0"
        >
          <svg
            className="w-[42%] h-[42%]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </nav>

      {/* Bottom-Left Editorial Copy, Free-Shipping Bar & Keycaps (Editorial preset only) */}
      {heroLayout === 'editorial' && (
        <>
          <p
            ref={descRef}
        data-d="6"
        className="px absolute left-[calc(56*var(--u))] bottom-[calc(146*var(--u))] z-5 text-[calc(16*var(--u))] font-medium leading-[1.38] text-[var(--ink)] m-0 max-w-[calc(360*var(--u))] small:relative small:left-auto small:bottom-auto small:text-[calc(13.5*var(--u))] small:max-w-full small:mt-[calc(4*var(--u))] group-data-[pre=true]/hero:opacity-0"
      >
        {p.desc}
      </p>

      {/* Bottom-Center Free-Shipping Capsule Bar */}
      <div
        ref={shipRef}
        data-d="6"
        aria-live="polite"
        className="px absolute left-[calc(50%-207*var(--u))] bottom-[calc(64*var(--u))] z-5 flex items-center gap-[calc(12*var(--u))] small:relative small:left-auto small:bottom-auto small:w-full small:gap-[calc(8*var(--u))] small:flex-wrap group-data-[pre=true]/hero:opacity-0"
      >
        <div
          aria-hidden="true"
          className="relative w-[calc(46*var(--u))] h-[calc(48*var(--u))] shrink-0 grid place-items-center"
        >
          <svg
            className="absolute inset-0 w-full h-full [filter:drop-shadow(0_calc(3*var(--u))_calc(10*var(--u))_color-mix(in_srgb,var(--sh)_14%,transparent))]"
            viewBox="0 0 100 104"
          >
            <path d="M50 3 L94 27 L94 77 L50 101 L6 77 L6 27 Z" fill="#fff" />
          </svg>
          <svg className="relative z-2 w-[54%] h-[54%]" viewBox="0 0 32 32">
            <polygon points="16,3 28,9.5 28,22.5 16,29 4,22.5 4,9.5" fill="var(--esp)" />
            <path
              d="M16 3 L28 9.5 L16 16 L4 9.5 Z M16 16 L16 29 M4 9.5 L4 22.5 L16 29 L28 22.5 L28 9.5"
              fill="none"
              stroke="var(--gold)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="relative w-[calc(228*var(--u))] h-[calc(38*var(--u))] rounded-[calc(19*var(--u))] bg-white p-[calc(3*var(--u))] shadow-[0_calc(4*var(--u))_calc(14*var(--u))_color-mix(in_srgb,var(--sh)_14%,transparent)] shrink-0 small:w-[calc(174*var(--u))] small:h-[calc(32*var(--u))]">
          <div className="relative w-full h-full rounded-[calc(16*var(--u))] overflow-hidden">
            <div
              className="relative h-full rounded-[calc(16*var(--u))] bg-[var(--esp)] overflow-hidden transition-[width] duration-1000 ease-[cubic-bezier(.22,1,.36,1)]"
              style={{width: `${pct}%`}}
            >
              <div className="absolute right-0 inset-y-0 w-[calc(18*var(--u))] bg-[var(--tip)]" />
            </div>
          </div>
          <div className="absolute right-[calc(40*var(--u))] top-1/2 -translate-y-1/2 text-[calc(16.5*var(--u))] font-extrabold leading-none whitespace-nowrap pointer-events-none [font-variant-numeric:tabular-nums] small:text-[calc(13*var(--u))] small:right-[calc(22*var(--u))]">
            <span style={{color: pct >= 78 ? '#fff' : 'var(--esp)'}}>${bagSubtotal}</span>{' '}
            <span className="text-[var(--tip)]">/ $150</span>
          </div>
        </div>

        <div className="inline-flex items-center gap-[calc(7*var(--u))] text-[calc(14.5*var(--u))] font-semibold text-[var(--ink)] whitespace-nowrap">
          <svg
            className="w-[calc(18*var(--u))] h-[calc(18*var(--u))]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 17h4V5H2v12h3" />
            <path d="M14 9h4l4 4v4h-3" />
            <circle cx="7.5" cy="17.5" r="2.2" />
            <circle cx="17.5" cy="17.5" r="2.2" />
          </svg>
          <span>{freeShip ? 'you ship free' : 'free shipping'}</span>
        </div>
      </div>

      {/* Console Action Keycaps */}
      <div className="contents small:grid small:grid-cols-2 small:gap-y-[calc(10*var(--u))] small:gap-x-[calc(12*var(--u))] small:w-full small:mt-[calc(4*var(--u))]">
        <button
          type="button"
          data-d="6"
          onClick={onOpenSizeGuide}
          className={`${actBtnCls} absolute left-[calc(56*var(--u))] bottom-[calc(68*var(--u))]`}
        >
          <span className={`${keycapCls} text-[calc(18*var(--u))]`}>X</span>
          <span>Size guide</span>
        </button>

        <button
          type="button"
          data-d="6"
          onClick={onInspect}
          className={`${actBtnCls} absolute left-[calc(196*var(--u))] bottom-[calc(68*var(--u))] small:inline-flex`}
        >
          <span className={`${keycapCls} text-[calc(14*var(--u))]`}>360</span>
          <span>Inspect ↗</span>
        </button>

        <button
          type="button"
          data-d="6"
          onClick={onToggleWishlist}
          className={`${actBtnCls} absolute left-[calc(50%+276*var(--u))] bottom-[calc(68*var(--u))]`}
        >
          <span ref={yKeyRef} className={`${keycapCls} text-[calc(18*var(--u))]`}>
            Y
            <span
              className={`absolute -top-[calc(5*var(--u))] -right-[calc(5*var(--u))] min-w-[calc(18*var(--u))] h-[calc(18*var(--u))] px-[calc(4*var(--u))] rounded-full bg-[var(--burnt)] text-white dark-theme:text-[var(--esp)] text-[calc(10.5*var(--u))] font-extrabold grid place-items-center transition-transform duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] ${
                isSaved ? 'scale-100' : 'scale-0'
              }`}
            >
              ♥
            </span>
          </span>
          <span>{isSaved ? 'Wishlisted' : 'Wishlist'}</span>
        </button>

        <button
          type="button"
          data-d="6"
          onClick={onAddToBag}
          className={`${actBtnCls} absolute right-[calc(52*var(--u))] bottom-[calc(68*var(--u))]`}
        >
          <span ref={bKeyRef} id="hero-b-key" className={`${keycapCls} text-[calc(18*var(--u))]`}>
            B
            <span
              className={`absolute -top-[calc(5*var(--u))] -right-[calc(5*var(--u))] min-w-[calc(18*var(--u))] h-[calc(18*var(--u))] px-[calc(4*var(--u))] rounded-full bg-[var(--burnt)] text-white dark-theme:text-[var(--esp)] text-[calc(10.5*var(--u))] font-extrabold grid place-items-center [font-variant-numeric:tabular-nums] transition-transform duration-350 ease-[cubic-bezier(.34,1.56,.64,1)] ${
                bagCount > 0 ? 'scale-100' : 'scale-0'
              }`}
            >
              {bagCount}
            </span>
          </span>
          <span>
            Add to bag{' '}
            <span className="ml-[calc(8*var(--u))] font-extrabold [font-variant-numeric:tabular-nums]">
              ${p.price}
            </span>
          </span>
        </button>
      </div>
        </>
      )}

      {/* Concept A: Minimal Flagship Full-Width Frosted Bottom Bar */}
      {heroLayout === 'minimal' && (
        <div className="fixed left-0 right-0 bottom-0 z-10 px-10 py-4 bg-[color-mix(in_srgb,var(--bgB)_56%,white_32%)] dark-theme:bg-[color-mix(in_srgb,var(--esp)_82%,transparent)] backdrop-blur-[20px] border-t border-[color-mix(in_srgb,var(--ink)_10%,transparent)] flex items-center justify-between gap-4 flex-wrap small:relative small:px-0 small:bg-transparent small:border-0">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="inline-flex items-center gap-2 py-2 px-4 rounded-full border border-[color-mix(in_srgb,var(--ink)_16%,transparent)] bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/8 text-[var(--ink)] font-[inherit] text-[13px] font-semibold cursor-pointer hover:border-[var(--hairStrong)]"
            >
              <span>Size guide</span>
            </button>
            <button
              type="button"
              onClick={onInspect}
              className="inline-flex items-center gap-1.5 border-0 bg-transparent text-[var(--ink)] font-[inherit] text-[13px] font-semibold cursor-pointer hover:opacity-75"
            >
              <span className="font-[family-name:var(--mono)] text-[11px] font-extrabold opacity-75">
                360°
              </span>
              <span>Inspect</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-[13px] font-semibold text-[var(--ink)] small:hidden">
            <span>{freeShip ? 'Free express shipping unlocked' : 'Free express shipping'}</span>
            <div className="w-24 h-[3px] rounded-full bg-[color-mix(in_srgb,var(--ink)_16%,transparent)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--esp)] dark-theme:bg-[var(--gold)] transition-[width] duration-700"
                style={{width: `${pct}%`}}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onAddToBag}
            className="inline-flex items-center gap-3 border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[13.5px] font-bold py-2.5 px-5 cursor-pointer shadow-[0_10px_24px_color-mix(in_srgb,var(--sh)_24%,transparent)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span>Add to bag</span>
            <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] font-extrabold">
              ${p.price}
            </span>
          </button>
        </div>
      )}

      {/* Concept C: Spatial Studio Split Floating Bottom Capsules */}
      {heroLayout === 'spatial' && (
        <div className="fixed left-0 right-0 bottom-6 z-10 px-9 flex items-center justify-between gap-3 flex-wrap pointer-events-none small:relative small:bottom-auto small:px-0">
          <div className="flex items-center gap-2.5 pointer-events-auto">
            <button
              type="button"
              onClick={onOpenSizeGuide}
              className="inline-flex items-center gap-2 py-2.5 px-4 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,var(--bgB)_48%,white_22%)] dark-theme:bg-[color-mix(in_srgb,var(--esp)_74%,transparent)] backdrop-blur-[18px] text-[var(--ink)] font-[inherit] text-[13px] font-semibold cursor-pointer shadow-[0_8px_22px_color-mix(in_srgb,var(--sh)_12%,transparent)] hover:-translate-y-px transition-transform"
            >
              <span>Size guide</span>
            </button>
            <button
              type="button"
              onClick={onInspect}
              className="inline-flex items-center gap-2 py-2.5 px-4 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,var(--bgB)_48%,white_22%)] dark-theme:bg-[color-mix(in_srgb,var(--esp)_74%,transparent)] backdrop-blur-[18px] text-[var(--ink)] font-[inherit] text-[13px] font-semibold cursor-pointer shadow-[0_8px_22px_color-mix(in_srgb,var(--sh)_12%,transparent)] hover:-translate-y-px transition-transform"
            >
              <span>Inspect</span>
            </button>
          </div>

          <div className="pointer-events-auto inline-flex items-center gap-2 py-2.5 px-4 rounded-full border border-[color-mix(in_srgb,var(--ink)_12%,transparent)] bg-[color-mix(in_srgb,var(--bgB)_48%,white_22%)] dark-theme:bg-[color-mix(in_srgb,var(--esp)_74%,transparent)] backdrop-blur-[18px] text-[var(--ink)] text-[13px] font-semibold shadow-[0_8px_22px_color-mix(in_srgb,var(--sh)_12%,transparent)] small:hidden">
            <span>{freeShip ? 'Free express shipping unlocked' : 'Free express shipping'}</span>
          </div>

          <button
            type="button"
            onClick={onAddToBag}
            className="pointer-events-auto inline-flex items-center gap-2.5 border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[13.5px] font-bold py-2.5 px-5 cursor-pointer shadow-[0_10px_26px_color-mix(in_srgb,var(--sh)_26%,transparent)] transition-transform duration-200 hover:-translate-y-0.5"
          >
            <span>Add to bag</span>
            <span className="font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] font-extrabold">
              ${p.price}
            </span>
            <span>›</span>
          </button>
        </div>
      )}
    </main>
  );
}
