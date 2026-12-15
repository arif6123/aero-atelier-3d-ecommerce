export interface ThemePalette {
  bgA: string;
  bgB: string;
  bgDeep: string;
  glow: string;
  ink: string;
  sub: string;
  esp: string;
  gold: string;
  burnt: string;
  tip: string;
  pale: string;
  sh: string;
  disc: string;
  keyInk: string;
  hexS: string;
  dark?: boolean;
}

export type FootwearCategory = 'Sneakers' | 'Running' | 'Boots' | 'Loafers' | 'Sandals' | 'Formal';
export type ProductGender = 'men' | 'women' | 'unisex';
export type CalloutCorner = 'tl' | 'tr' | 'bl';

export interface ProductInventoryItem {
  sizeId: string;
  us: string;
  eu: string;
  cm: string;
  stock: number;
  status: string;
}

export interface Product {
  id?: string;
  num: string;
  name: string;
  model: string;
  cat: FootwearCategory;
  gender: ProductGender;
  price: number;
  isNew: boolean;
  w: number;
  h: number;
  bbox: readonly [number, number, number, number];
  url: string;
  isLocal?: boolean;
  sizes: readonly string[];
  specs: readonly [string, string, string, string, string, string];
  callouts: readonly [string, string, string];
  pins: readonly [
    readonly [number, number, CalloutCorner],
    readonly [number, number, CalloutCorner],
    readonly [number, number, CalloutCorner],
  ];
  desc: string;
  rating: string;
  turntableUrls?: readonly string[];
  modelGlb?: string;
  modelRotY?: number;
  inventory?: readonly ProductInventoryItem[];
  totalStock?: number;
  active?: boolean;
  sortOrder?: number;
}

export interface ShoeSize {
  us: string;
  eu: string;
  cm: string;
  stock: string;
}

export const THEME_KEYS = [
  'bgA', 'bgB', 'bgDeep', 'glow', 'ink', 'sub', 'esp', 'gold', 'burnt', 'tip', 'pale', 'sh', 'disc', 'keyInk', 'hexS',
] as const;

export const START_IDX = 5; // Default featured silhouette index (#06 Ember Aero Drift)

const API_ORIGIN = (
  (import.meta as any).env?.VITE_API_ORIGIN || 'http://localhost:4000'
).replace(/\/+$/, '');

const BUNDLED_MODELS = new Set([
  '01-polar-glide.glb',
  '02-wave-shift.glb',
  '03-moss-trail.glb',
  '04-volt-surge.glb',
  '05-dune-pacer.glb',
  '06-aero-drift.glb',
  '07-reef-dash.glb',
  '08-bloom-rise.glb',
  '09-ruby-pulse.glb',
  '10-lilac-float.glb',
  '11-dusk-racer.glb',
  '12-mono-flux.glb',
  '13-ridge-chelsea.glb',
  '14-velvet-penny.glb',
  '15-dune-sculpt.glb',
  '16-nocturne-derby.glb',
]);

const BUNDLED_IMAGES = new Set([
  'boot-chelsea.png',
  'loafer-penny.png',
  'sandal-mule.png',
  'formal-derby.png',
]);

export const resolveAssetUrl = (url?: string | null) => {
  if (!url) return '';
  if (url.startsWith('/uploads/models/')) {
    const file = url.slice('/uploads/models/'.length);
    if (BUNDLED_MODELS.has(file)) return `/src/assets/models/${file}`;
  }
  if (url.startsWith('/uploads/images/')) {
    const file = url.slice('/uploads/images/'.length);
    if (BUNDLED_IMAGES.has(file)) return `/src/assets/images/${file}`;
  }
  if (url.startsWith('/uploads/')) return `${API_ORIGIN}${url}`;
  return url;
};

export const imgSrc = (p: Product, w: number) => {
  if (p.url.startsWith('/uploads/')) return resolveAssetUrl(p.url);
  if (p.isLocal) return p.url;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(p.url)}&w=${w}&q=85`;
};

export const shoeAr = (p: Product) =>
  ((p.bbox[2] - p.bbox[0]) * p.w) / ((p.bbox[3] - p.bbox[1]) * p.h);

export const computeMaxBoxAr = (products: readonly Product[]) => {
  if (!products.length) return 1.5;
  const sample = products.slice(0, Math.min(12, products.length));
  return Math.max(...sample.map(shoeAr));
};
