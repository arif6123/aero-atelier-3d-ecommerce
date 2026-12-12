import type {CSSProperties} from 'react';
import {imgSrc, shoeAr, type Product} from '../data/shoes';

interface FitImageProps {
  product: Product;
  width: number;
  targetBoxAr?: number;
  priority?: boolean;
  scaleLocal?: boolean;
  imgRef?: (el: HTMLImageElement | null) => void;
}

export function FitImage({
  product,
  width,
  targetBoxAr,
  priority,
  scaleLocal = false,
  imgRef,
}: FitImageProps) {
  const [x0, y0, x1, y1] = product.bbox;
  const bw = x1 - x0;
  const bh = y1 - y0;
  const ar = shoeAr(product);

  let wrapStyle: CSSProperties;
  if (targetBoxAr != null) {
    if (ar >= targetBoxAr) {
      const hp = (targetBoxAr / ar) * 100;
      wrapStyle = {
        position: 'absolute',
        width: '100%',
        height: `${hp}%`,
        left: '0',
        top: `${100 - hp}%`,
      };
    } else {
      const wp = (ar / targetBoxAr) * 100;
      wrapStyle = {
        position: 'absolute',
        height: '100%',
        width: `${wp}%`,
        top: '0',
        left: `${(100 - wp) / 2}%`,
      };
    }
  } else {
    wrapStyle = {
      position: 'relative',
      width: '100%',
      paddingTop: `${100 / ar}%`,
    };
  }

  if (scaleLocal && product.isLocal) {
    wrapStyle.transform = 'scale(1.06)';
    wrapStyle.transformOrigin = 'bottom center';
  }

  return (
    <div className="overflow-hidden" style={wrapStyle}>
      <img
        ref={imgRef}
        src={imgSrc(product, width)}
        alt={`${product.model} in ${product.name}`}
        draggable={false}
        referrerPolicy={product.isLocal ? undefined : 'no-referrer'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        className="absolute block max-w-none pointer-events-none select-none"
        style={{
          width: `${100 / bw}%`,
          height: `${100 / bh}%`,
          left: `${(-x0 / bw) * 100}%`,
          top: `${(-y0 / bh) * 100}%`,
        }}
      />
    </div>
  );
}
