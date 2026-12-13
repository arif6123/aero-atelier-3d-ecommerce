import {useCallback, useEffect, useRef, useState} from 'react';
import {
  resolveAssetUrl,
  START_IDX,
  type Product,
  type ShoeSize,
  type ThemePalette,
} from '../data/shoes';
import {FitImage} from './FitImage';
import {HexBadge} from './HexBadge';
import {Shoe3DViewer} from './Shoe3DViewer';

interface PdpViewProps {
  active: boolean;
  products: readonly Product[];
  themes: Record<string, ThemePalette>;
  sizes: readonly ShoeSize[];
  productIdx: number;
  angle: number;
  selectedSize: string;
  isSaved: boolean;
  onBackToArchive: () => void;
  onChangeAngle: (angle: number) => void;
  onSelectProduct: (idx: number) => void;
  onSelectSize: (us: string) => void;
  onToggleWishlist: (num: string) => void;
  onAddToBag: (product: Product, size: string, sourceRect: DOMRect) => void;
}

interface CalloutGeometry {
  viewBox: string;
  items: {
    points: string;
    dotLeft: string;
    dotTop: string;
    corner: 'tl' | 'tr' | 'bl';
  }[];
}

const ANGLE_LABELS = ['PROFILE 0°', 'QUARTER 35°', 'SOLE MACRO', 'EXPLODED SPECS'] as const;

const ANGLE_TRANSFORMS: Record<number, string> = {
  0: 'translateY(0) scale(1) rotateY(0deg) rotateX(0deg)',
  1: 'translateY(-6px) scale(1.04) rotateY(-26deg) rotateX(8deg) rotateZ(-4deg)',
  2: 'translateY(-14%) scale(1.48) rotateY(10deg) rotateX(16deg) rotateZ(4deg)',
  3: 'translateY(-8px) scale(1.02) rotateY(-6deg) rotateX(3deg) rotateZ(-1.5deg)',
};

export function PdpView({
  active,
  products,
  themes,
  sizes,
  productIdx,
  angle,
  selectedSize,
  isSaved,
  onBackToArchive,
  onChangeAngle,
  onSelectProduct,
  onSelectSize,
  onToggleWishlist,
  onAddToBag,
}: PdpViewProps) {
  const p = products[productIdx] ?? products[0];
  const resolvedGlb = p.modelGlb ? resolveAssetUrl(p.modelGlb) : undefined;
  const has3D = Boolean(resolvedGlb);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const hoverTiltRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const studioGlowRef = useRef<HTMLDivElement | null>(null);

  const activeRef = useRef(active);
  const angleRef = useRef(angle);
  const has3DRef = useRef(has3D);
  activeRef.current = active;
  angleRef.current = angle;
  has3DRef.current = has3D;

  // 3D drag + hover state
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{x: number; y: number; yaw: number; pitch: number}>({
    x: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
  });
  const dragDeltaRef = useRef<{yaw: number; pitch: number}>({yaw: 0, pitch: 0});
  const [hasHovered, setHasHovered] = useState(false);
  const [geom, setGeom] = useState<CalloutGeometry>({
    viewBox: '0 0 600 460',
    items: [],
  });

  // Reset drag delta when switching product or preset angle
  useEffect(() => {
    dragDeltaRef.current = {yaw: 0, pitch: 0};
  }, [productIdx, angle]);

  const computeCallouts = useCallback(() => {
    const canvasEl = canvasRef.current;
    const orbitEl = orbitRef.current;
    if (!canvasEl || !orbitEl) return;

    const cRect = canvasEl.getBoundingClientRect();
    const sRect = orbitEl.getBoundingClientRect();
    if (cRect.width < 10 || cRect.height < 10) return;

    const W = Math.round(cRect.width);
    const H = Math.round(cRect.height);

    const cornerTargets = {
      tl: [Math.round(W * 0.16), Math.round(H * 0.12)],
      tr: [Math.round(W * 0.84), Math.round(H * 0.16)],
      bl: [Math.round(W * 0.18), Math.round(H * 0.9)],
    };

    const items = p.pins.map(([xPct, yPct, corner]) => {
      const px = sRect.left - cRect.left + (sRect.width * xPct) / 100;
      const py = sRect.top - cRect.top + (sRect.height * yPct) / 100;
      const [lx, ly] = cornerTargets[corner];
      const elbowX = corner === 'tr' ? lx - 72 : lx + 72;
      return {
        points: `${lx},${ly} ${elbowX},${ly} ${px.toFixed(1)},${py.toFixed(1)}`,
        dotLeft: `${px.toFixed(1)}px`,
        dotTop: `${py.toFixed(1)}px`,
        corner,
      };
    });

    setGeom({viewBox: `0 0 ${W} ${H}`, items});
  }, [p.pins]);

  useEffect(() => {
    if (!active) return;
    const raf = requestAnimationFrame(computeCallouts);
    const timer = window.setTimeout(computeCallouts, 420);
    window.addEventListener('resize', computeCallouts, {passive: true});
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener('resize', computeCallouts);
    };
  }, [active, angle, productIdx, computeCallouts]);

  // Interactive 3D hover + drag loop (background giant title stays 100% locked!)
  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const rmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    let rafId = 0;
    const startTime = performance.now();

    const onPointerDown = (e: PointerEvent) => {
      if (!activeRef.current || e.button > 0) return;
      isDraggingRef.current = true;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        yaw: dragDeltaRef.current.yaw,
        pitch: dragDeltaRef.current.pitch,
      };
      canvasEl.setPointerCapture?.(e.pointerId);
    };

    // Rotation only happens while the mouse button is held (click + drag). Plain hover does nothing.
    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current || rmMQ.matches || !isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;

      if (has3DRef.current) {
        dragDeltaRef.current = {
          yaw: dragStartRef.current.yaw + dx * 0.012,
          pitch: Math.max(-0.85, Math.min(0.85, dragStartRef.current.pitch + dy * 0.008)),
        };
      } else {
        tx = Math.max(-1, Math.min(1, dx / 180));
        ty = Math.max(-1, Math.min(1, dy / 140));
      }
      setHasHovered(true);
    };

    const endDrag = (e?: PointerEvent) => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      if (e) canvasEl.releasePointerCapture?.(e.pointerId);
      // 2D studio shots spring back to rest; 3D mesh stays where the user left it.
      tx = 0;
      ty = 0;
    };
    const onPointerUp = (e: PointerEvent) => endDrag(e);
    const onBlur = () => endDrag();

    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove, {passive: true});
    canvasEl.addEventListener('pointerup', onPointerUp);
    canvasEl.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onBlur);

    const tick = (now: number) => {
      if (activeRef.current && !rmMQ.matches) {
        mx += (tx - mx) * 0.085;
        my += (ty - my) * 0.085;

        const curAngle = angleRef.current;
        const amp = curAngle === 3 ? 0.45 : curAngle === 2 ? 0.65 : 1;
        const bob = Math.sin(((now - startTime) / 4200) * Math.PI * 2) * (curAngle === 2 ? -2 : -5);

        if (!has3DRef.current && hoverTiltRef.current) {
          const yaw = mx * 24 * amp;
          const pitch = -my * 12 * amp;
          const bank = -mx * 2.4 * amp;
          const moveX = mx * 14 * amp;
          const moveY = my * 7 * amp + bob;
          hoverTiltRef.current.style.transform = `translate3d(${moveX.toFixed(2)}px, ${moveY.toFixed(2)}px, 0) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) rotateZ(${bank.toFixed(2)}deg)`;
        } else if (hoverTiltRef.current) {
          hoverTiltRef.current.style.transform = '';
        }

        if (shadowRef.current) {
          const sScale = 1 + (bob / -5) * 0.04 - Math.abs(mx) * 0.05;
          shadowRef.current.style.transform = `translateX(-50%) translate3d(${(mx * 14 * amp).toFixed(2)}px, 0, 0) scale(${sScale.toFixed(4)}, 1)`;
        }
        if (studioGlowRef.current) {
          studioGlowRef.current.style.transform = `translate(-50%, -50%) translate3d(${(mx * 34).toFixed(2)}px, ${(my * 20).toFixed(2)}px, 0)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      canvasEl.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const curSz = sizes.find((s) => s.us === selectedSize) ?? sizes[6] ?? sizes[0];
  const curInv = p.inventory?.find((inv) => inv.us === selectedSize);
  const curStockLabel = curInv ? curInv.status : curSz.stock;
  const calloutsVisible = angle === 3;

  return (
    <section
      id="view-pdp"
      aria-label="Exploded 360 Product Stage"
      className={`fixed inset-0 z-10 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] transition-[opacity,transform] duration-520 ease-[cubic-bezier(.22,1,.36,1)] ${
        active
          ? 'opacity-100 pointer-events-auto translate-y-0'
          : 'opacity-0 pointer-events-none translate-y-[14px]'
      }`}
    >
      <div className="max-w-[1380px] mx-auto min-h-full pt-[calc(84*var(--u))] px-[52px] pb-[54px] grid grid-cols-[minmax(0,1.32fr)_minmax(340px,0.88fr)] gap-11 items-center small:grid-cols-[minmax(0,1fr)] small:gap-6 small:pt-20 small:px-[18px] small:pb-16">
        {/* Left 60%: Locked Giant Title + Interactive 360° 3D / 2.5D Shoe + Callouts */}
        <div className="relative min-h-[600px] flex flex-col justify-between small:min-w-0 small:min-h-[390px]">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <button
              type="button"
              onClick={onBackToArchive}
              className="self-start inline-flex items-center gap-2 border border-[var(--hairStrong)] bg-transparent text-[var(--ink)] font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.08em] py-[7px] px-3.5 rounded-full cursor-pointer z-5 hover:bg-[var(--esp)] hover:text-[var(--gold)] hover:border-[var(--esp)]"
            >
              ← BACK TO ARCHIVE
            </button>

            <div className="flex items-center gap-2.5">
              {has3D ? (
                <span className="font-[family-name:var(--mono)] text-[10px] font-extrabold tracking-[0.12em] py-1 px-2.5 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)]">
                  360° 3D MESH LIVE
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectProduct(START_IDX)}
                  className="font-[family-name:var(--mono)] text-[10px] font-extrabold tracking-[0.1em] py-1 px-2.5 rounded-full border border-[var(--hairStrong)] bg-transparent text-[var(--ink)] cursor-pointer hover:bg-[var(--esp)] hover:text-[var(--gold)] hover:border-[var(--esp)] transition-colors"
                >
                  2D STUDIO · VIEW LIVE 3D SNEAKER ↗
                </button>
              )}
              <span className="font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.12em] text-[var(--sub)]">
                SKU // AD-{p.num} · {p.cat.toUpperCase()}
              </span>
            </div>
          </div>

          <div
            ref={canvasRef}
            id="pdp-canvas"
            onDragStart={(e) => e.preventDefault()}
            className="relative h-[460px] grid place-items-center perspective-[1200px] [container-type:inline-size] cursor-grab active:cursor-grabbing touch-pan-y select-none small:h-[320px]"
          >
            {/* Dynamic Studio Specular Aura */}
            <div
              ref={studioGlowRef}
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[56%] h-[52%] rounded-full pointer-events-none blur-2xl opacity-50 bg-[radial-gradient(circle,color-mix(in_srgb,var(--glow)_60%,transparent)_0%,transparent_68%)] will-change-transform z-0"
            />

            {/* Locked & Stationary Giant Background Wordmark */}
            <div
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden pointer-events-none z-0"
            >
              <div
                id="pdp-giant-word"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[calc(min(19.5cqi,175px)*var(--pdp-gk))] font-black tracking-[-0.055em] leading-[0.92] text-[color-mix(in_srgb,#fff_84%,transparent)] dark-theme:text-white/14 whitespace-nowrap pointer-events-none select-none"
              >
                {p.model}
              </div>
            </div>

            <div
              ref={shadowRef}
              className="absolute bottom-[22px] left-1/2 -translate-x-1/2 w-[72%] h-[30px] rounded-full blur-[5px] bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--sh)_36%,transparent),transparent_72%)] will-change-transform z-1"
            />

            <div
              ref={orbitRef}
              onTransitionEnd={computeCallouts}
              style={
                has3D
                  ? undefined
                  : {transform: ANGLE_TRANSFORMS[angle] ?? ANGLE_TRANSFORMS[0]}
              }
              className={`relative z-2 transition-transform duration-850 ease-[cubic-bezier(.22,1,.36,1)] [transform-style:preserve-3d] will-change-transform ${
                has3D ? 'w-full max-w-[720px] h-[460px] small:h-[320px]' : 'w-[min(460px,84%)]'
              }`}
            >
              {has3D && resolvedGlb ? (
                <Shoe3DViewer
                  key={resolvedGlb}
                  modelUrl={resolvedGlb}
                  baseRotY={p.modelRotY ?? 0}
                  angle={angle}
                  hoverX={0}
                  hoverY={0}
                  isDraggingRef={isDraggingRef}
                  dragDeltaRef={dragDeltaRef}
                  rimColor={themes[p.name]?.gold}
                  underColor={themes[p.name]?.bgA}
                  onModelReady={computeCallouts}
                />
              ) : (
                <div
                  ref={hoverTiltRef}
                  id="pdp-hover-tilt"
                  className="w-full h-full [transform-style:preserve-3d] will-change-transform"
                >
                  <FitImage product={p} width={p.w === 3504 ? 3504 : 1600} />
                </div>
              )}
            </div>

            {/* Subtle 3D hover affordance */}
            <div
              aria-hidden="true"
              className={`absolute bottom-3 right-3 z-5 font-[family-name:var(--mono)] text-[9.5px] font-bold tracking-[0.14em] text-[var(--sub)] transition-opacity duration-500 pointer-events-none small:hidden ${
                hasHovered ? 'opacity-40' : 'opacity-85'
              }`}
            >
              {has3D ? 'CLICK + DRAG TO ROTATE 360°' : 'CLICK + DRAG TO TILT'}
            </div>

            {/* Exploded Technical Callout Pins */}
            <div
              aria-hidden="true"
              className={`absolute inset-0 z-6 pointer-events-none transition-opacity duration-450 ${
                calloutsVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <svg
                className="absolute inset-0 w-full h-full"
                viewBox={geom.viewBox}
                preserveAspectRatio="xMidYMid meet"
              >
                {geom.items.map((item, idx) => (
                  <polyline
                    key={idx}
                    points={item.points}
                    className={`fill-none stroke-[var(--ink)] stroke-[1.5] [stroke-dasharray:4_4] transition-[stroke-dashoffset] duration-1000 ease-[cubic-bezier(.22,1,.36,1)] ${
                      calloutsVisible ? '[stroke-dashoffset:0]' : '[stroke-dashoffset:320]'
                    }`}
                  />
                ))}
              </svg>

              {geom.items.map((item, idx) => {
                const cornerCls =
                  item.corner === 'tl'
                    ? 'left-[2%] top-[7%]'
                    : item.corner === 'tr'
                      ? 'right-[2%] top-[11%]'
                      : 'left-[2%] bottom-[4%]';
                return (
                  <div key={idx}>
                    <span
                      style={{left: item.dotLeft, top: item.dotTop}}
                      className={`absolute w-3 h-3 rounded-full bg-[var(--burnt)] border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.28)] transition-transform duration-450 delay-200 ease-[cubic-bezier(.34,1.56,.64,1)] ${
                        calloutsVisible
                          ? '-translate-x-1/2 -translate-y-1/2 scale-100'
                          : '-translate-x-1/2 -translate-y-1/2 scale-0'
                      }`}
                    />
                    <div
                      className={`absolute py-1.5 px-[11px] rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[family-name:var(--mono)] text-[10px] small:text-[9px] small:py-1 small:px-2 font-extrabold tracking-[0.08em] whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.22)] transition-[transform,opacity] duration-550 delay-150 ease-[cubic-bezier(.22,1,.36,1)] ${cornerCls} ${
                        calloutsVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
                      }`}
                    >
                      {p.callouts[idx]}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div
            className="flex items-center justify-center gap-2 flex-wrap pt-3.5 border-t border-[var(--hair)]"
            role="tablist"
            aria-label="Inspection angles"
          >
            {ANGLE_LABELS.map((lbl, idx) => {
              const isAct = angle === idx;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => onChangeAngle(idx)}
                  className={`border font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.07em] py-2 px-3.5 rounded-full cursor-pointer transition-all duration-250 ${
                    isAct
                      ? 'bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] dark-theme:border-[var(--gold)]'
                      : 'bg-transparent text-[var(--sub)] border-[var(--hairStrong)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 40%: Open Floating Spec Column */}
        <div className="flex flex-col gap-5 border-l border-[var(--hair)] pl-9 small:min-w-0 small:border-l-0 small:border-t small:pl-0 small:pt-6">
          <div className="flex items-center gap-4">
            <HexBadge
              className="w-[58px] h-[64px]"
              innerClassName="text-[17px] font-extrabold [font-variant-numeric:tabular-nums]"
            >
              {p.num}
            </HexBadge>
            <div>
              <div className="font-[family-name:var(--mono)] text-[11px] font-bold tracking-[0.14em] text-[var(--sub)]">
                {p.gender === 'unisex' ? 'UNISEX' : p.gender.toUpperCase()} · {p.cat.toUpperCase()} ·{' '}
                {p.name.toUpperCase()}
              </div>
              <h2 className="m-0 text-[clamp(32px,3.2vw,46px)] font-black tracking-[-0.04em] leading-[0.98]">
                {p.model}
              </h2>
            </div>
          </div>

          <div className="flex items-baseline justify-between pb-3.5 border-b border-[var(--hair)]">
            <div className="text-[28px] font-black tracking-[-0.03em] [font-variant-numeric:tabular-nums]">
              ${p.price}
            </div>
            <div className="font-[family-name:var(--mono)] text-xs font-bold text-[var(--sub)]">
              {p.rating}
            </div>
          </div>

          <p className="m-0 text-[15px] leading-[1.52] text-[var(--ink)] font-medium">{p.desc}</p>

          {/* 16-Silhouette Colourway Orbit */}
          <div>
            <div className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.12em] text-[var(--sub)] mb-2.5">
              SILHOUETTE &amp; COLOURWAY SWITCH
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {products.map((item, idx) => {
                const t = themes[item.name] ?? Object.values(themes)[0];
                if (!t) return null;
                const isAct = idx === productIdx;
                return (
                  <button
                    key={item.num}
                    type="button"
                    title={`${item.model} (${item.name})`}
                    onClick={() => onSelectProduct(idx)}
                    style={{background: `linear-gradient(135deg, ${t.bgA}, ${t.bgB})`}}
                    className={`w-[18px] h-[18px] rounded-full border-2 border-white/85 cursor-pointer p-0 transition-[transform,box-shadow] duration-280 hover:scale-[1.22] ${
                      isAct
                        ? 'scale-[1.25] shadow-[0_0_0_2px_var(--esp),0_4px_10px_rgba(0,0,0,0.22)] dark-theme:shadow-[0_0_0_2px_var(--gold),0_4px_10px_rgba(0,0,0,0.35)]'
                        : 'shadow-[0_2px_6px_rgba(0,0,0,0.16)]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Tactile US/EU/CM Size Matrix */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="font-[family-name:var(--mono)] text-[10.5px] font-bold tracking-[0.12em] text-[var(--sub)]">
                SELECT FIT (US / EU / CM)
              </span>
              <span className="font-[family-name:var(--mono)] text-[10.5px] font-extrabold text-[var(--burnt)]">
                {curStockLabel} · READY TO DISPATCH
              </span>
            </div>

            <div className="grid grid-cols-4 gap-[7px]">
              {sizes.map((sz) => {
                const avail = p.sizes.includes(sz.us);
                const isAct = sz.us === selectedSize;
                return (
                  <button
                    key={sz.us}
                    type="button"
                    disabled={!avail}
                    onClick={() => avail && onSelectSize(sz.us)}
                    className={`border rounded-full py-[9px] px-1.5 font-[family-name:var(--mono)] text-[11.5px] font-extrabold flex flex-col items-center leading-[1.15] transition-all duration-220 ${
                      !avail
                        ? 'opacity-40 cursor-not-allowed border-[var(--hairStrong)] bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/6 text-[var(--ink)]'
                        : isAct
                          ? 'cursor-pointer bg-[var(--esp)] text-[var(--gold)] border-[var(--esp)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] dark-theme:border-[var(--gold)]'
                          : 'cursor-pointer border-[var(--hairStrong)] bg-[color-mix(in_srgb,#fff_36%,transparent)] dark-theme:bg-white/6 text-[var(--ink)] hover:border-[var(--ink)] hover:-translate-y-px'
                    }`}
                  >
                    <strong>US {sz.us}</strong>
                    <span className="text-[9px] opacity-72 font-semibold mt-0.5">
                      {avail ? `EU ${sz.eu} · ${sz.cm}` : 'SOLD OUT'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-3 pt-2">
            <button
              type="button"
              onClick={() => onToggleWishlist(p.num)}
              className="border border-[var(--hairStrong)] rounded-full bg-transparent text-[var(--ink)] font-[inherit] text-sm font-bold py-[13px] px-[18px] inline-flex items-center gap-2.5 cursor-pointer transition-[background-color,transform] duration-250 hover:bg-[color-mix(in_srgb,#fff_30%,transparent)] hover:-translate-y-px"
            >
              <span className="grid place-items-center w-7 h-7 rounded-full bg-white text-[var(--keyInk)] text-[13px] font-extrabold shadow-[0_2px_8px_rgba(0,0,0,0.14)]">
                Y
              </span>
              <span>{isSaved ? 'SAVED ♥' : 'SAVE'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const rect = orbitRef.current?.getBoundingClientRect();
                if (rect) onAddToBag(p, selectedSize, rect);
              }}
              className="border-0 rounded-full bg-[var(--esp)] text-[var(--gold)] dark-theme:bg-[var(--gold)] dark-theme:text-[var(--esp)] font-[inherit] text-[15px] font-extrabold tracking-[0.01em] py-[13px] px-[22px] inline-flex items-center justify-center gap-3 cursor-pointer shadow-[0_12px_28px_color-mix(in_srgb,var(--sh)_28%,transparent)] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-0.5"
            >
              <span className="grid place-items-center w-7 h-7 rounded-full bg-white text-[var(--keyInk)] text-[13px] font-extrabold shadow-[0_2px_8px_rgba(0,0,0,0.14)]">
                B
              </span>
              <span>ADD TO BAG — ${p.price}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
