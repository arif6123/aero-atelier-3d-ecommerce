import {useEffect, useRef} from 'react';
import {shoeAr, type Product} from '../data/shoes';
import {FitImage} from './FitImage';

export interface FlyerItem {
  id: number;
  product: Product;
  startRect: {left: number; top: number; width: number; height: number};
  endCenter: {x: number; y: number};
}

interface BagFlyerProps {
  flyer: FlyerItem;
  maxBoxAr?: number;
  onLand: (id: number, product: Product) => void;
}

export function BagFlyer({flyer, maxBoxAr = 1.5, onLand}: BagFlyerProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const onLandRef = useRef(onLand);
  onLandRef.current = onLand;

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const {startRect, endCenter} = flyer;
    const sx = startRect.left;
    const sy = startRect.top;
    const ex = endCenter.x - startRect.width / 2;
    const ey = endCenter.y - startRect.height / 2;
    const cx = (sx + ex) / 2 + (ex - sx) * 0.1;
    const cy = Math.min(sy, ey) - 160;

    const frames: Keyframe[] = [];
    const steps = 16;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const mt = 1 - t;
      const x = mt * mt * sx + 2 * mt * t * cx + t * t * ex;
      const y = mt * mt * sy + 2 * mt * t * cy + t * t * ey;
      const sc = 1 - 0.88 * t;
      const rot = -18 * t;
      frames.push({
        transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${sc.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        opacity: t > 0.92 ? 0 : 1,
      });
    }

    const anim = el.animate(frames, {
      duration: 860,
      easing: 'cubic-bezier(.45,0,.35,1)',
      fill: 'forwards',
    });

    let cancelled = false;
    anim.finished
      .then(() => {
        if (!cancelled) onLandRef.current(flyer.id, flyer.product);
      })
      .catch(() => {
        if (!cancelled) onLandRef.current(flyer.id, flyer.product);
      });

    return () => {
      cancelled = true;
      anim.cancel();
    };
  }, [flyer]);

  const width = flyer.product.w === 3504 ? 1600 : 800;
  const targetBoxAr = shoeAr(flyer.product) > 1.5 ? undefined : maxBoxAr;

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="fixed left-0 top-0 z-98 pointer-events-none origin-center will-change-[transform,opacity]"
      style={{
        width: `${flyer.startRect.width}px`,
        height: `${flyer.startRect.height}px`,
      }}
    >
      <FitImage product={flyer.product} width={width} targetBoxAr={targetBoxAr} />
    </div>
  );
}
