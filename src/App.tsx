import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {api, getSessionId, type HeroLayout, type ValidatedPromo} from './api/client';
import {AdminDashboard} from './components/AdminDashboard';
import {ArchiveView, type ArchiveFilters} from './components/ArchiveView';
import {BagFlyer, type FlyerItem} from './components/BagFlyer';
import {CheckoutView} from './components/CheckoutView';
import {ConfirmedView} from './components/ConfirmedView';
import {ConsoleBar, type AppView} from './components/ConsoleBar';
import {HeroView} from './components/HeroView';
import {HexSymbolDefs} from './components/HexBadge';
import {PdpView} from './components/PdpView';
import {SizeGuideModal} from './components/SizeGuideModal';
import {VaultDrawer, type BagItem} from './components/VaultDrawer';
import {WishlistDrawer} from './components/WishlistDrawer';
import {
  computeMaxBoxAr,
  START_IDX,
  THEME_KEYS,
  type FootwearCategory,
  type Product,
  type ShoeSize,
  type ThemePalette,
} from './data/shoes';

const SMALL_MQ_QUERY = '(max-width: 820px), (max-aspect-ratio: 1/1)';
const FINE_MQ_QUERY = '(pointer: fine)';
const RM_MQ_QUERY = '(prefers-reduced-motion: reduce)';

const DEFAULT_FILTERS: ArchiveFilters = {
  gender: 'all',
  cat: 'ALL',
  colour: 'ALL',
  price: 'all',
  size: 'all',
  query: '',
};

function populateMeasureHost(el: HTMLDivElement, modelName: string) {
  el.textContent = '';
  const parts = modelName.split(' ');
  parts.forEach((word, wi) => {
    if (wi > 0) {
      const sp = document.createElement('span');
      sp.style.display = 'inline-block';
      sp.style.width = '1.0em';
      sp.style.flexShrink = '0';
      el.appendChild(sp);
    }
    const w = document.createElement('span');
    w.style.display = 'inline-flex';
    for (const ch of word) {
      const s = document.createElement('span');
      s.textContent = ch;
      w.appendChild(s);
    }
    el.appendChild(w);
  });
}

function viewFromPath(pathname: string): AppView {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin') return 'admin';
  if (clean === '/collection' || clean === '/archive') return 'archive';
  return 'hero';
}

function pathForView(v: AppView): string | null {
  if (v === 'hero') return '/';
  if (v === 'archive') return '/collection';
  if (v === 'admin') return '/admin';
  return null;
}

export default function App() {
  // 100% Live API-backed Storefront Data
  const [products, setProducts] = useState<readonly Product[]>([]);
  const [themes, setThemes] = useState<Record<string, ThemePalette>>({});
  const [sizes, setSizes] = useState<readonly ShoeSize[]>([]);
  const [heroLayout, setHeroLayout] = useState<HeroLayout>('editorial');
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // App State
  const [view, setViewState] = useState<AppView>(() =>
    typeof window !== 'undefined' ? viewFromPath(window.location.pathname) : 'hero',
  );
  const [heroIdx, setHeroIdx] = useState(START_IDX);
  const [leavingIdx, setLeavingIdx] = useState<number | null>(null);
  const [giantModel, setGiantModel] = useState('');
  const [pdpIdx, setPdpIdx] = useState(0);
  const [pdpAngle, setPdpAngle] = useState(0);
  const [selectedSize, setSelectedSize] = useState('10');
  const [wishlist, setWishlist] = useState<Set<string>>(() => new Set());
  const [bag, setBag] = useState<BagItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<ValidatedPromo | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [delivery, setDelivery] = useState<'standard' | 'express'>('standard');
  const [payRail, setPayRail] = useState('VISA •••• 4242');
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [points, setPoints] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [lastOrderNumber, setLastOrderNumber] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confAuthorizing, setConfAuthorizing] = useState(false);
  const [archiveFilters, setArchiveFilters] = useState<ArchiveFilters>(DEFAULT_FILTERS);
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [isPreIntro, setIsPreIntro] = useState(true);
  const [flyers, setFlyers] = useState<FlyerItem[]>([]);

  // DOM Refs
  const stageRef = useRef<HTMLElement | null>(null);
  const archiveScrollRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const specPanelRef = useRef<HTMLElement | null>(null);
  const giantRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const shoeWrapRef = useRef<HTMLDivElement | null>(null);
  const shoeFloatRef = useRef<HTMLDivElement | null>(null);
  const shoeLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const initialShoeImgRef = useRef<HTMLImageElement | null>(null);
  const silStripRef = useRef<HTMLDivElement | null>(null);
  const prevBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const railRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const initialThumbImgRefs = useRef<Record<number, HTMLImageElement | null>>({});
  const descRef = useRef<HTMLParagraphElement | null>(null);
  const shipRef = useRef<HTMLDivElement | null>(null);
  const yKeyRef = useRef<HTMLSpanElement | null>(null);
  const bKeyRef = useRef<HTMLSpanElement | null>(null);

  // Mutable Engine Refs
  const productsRef = useRef(products);
  const themesRef = useRef(themes);
  const viewRef = useRef(view);
  const heroIdxRef = useRef(heroIdx);
  const pdpIdxRef = useRef(pdpIdx);
  const selectedSizeRef = useRef(selectedSize);
  const bagRef = useRef(bag);
  const appliedPromoRef = useRef(appliedPromo);
  const deliveryRef = useRef(delivery);
  const bagOpenRef = useRef(bagOpen);
  const wishlistOpenRef = useRef(wishlistOpen);
  const sizeModalOpenRef = useRef(sizeModalOpen);
  const busyRef = useRef(false);
  const queuedRef = useRef<number | null>(null);
  const nameTokRef = useRef(0);
  const pillAnimRef = useRef<Animation | null>(null);
  const floatOnRef = useRef(false);
  const floatStartRef = useRef(0);
  const autoTimerRef = useRef<number | null>(null);
  const autoStoppedRef = useRef(false);
  const refEmRef = useRef(0);
  const flyerIdRef = useRef(0);
  const confTimerRef = useRef<number | null>(null);
  const pendingFlyerSizeRef = useRef<Map<number, string>>(new Map());
  const prefersReducedRef = useRef(
    typeof window !== 'undefined' ? window.matchMedia(RM_MQ_QUERY).matches : false,
  );

  productsRef.current = products;
  themesRef.current = themes;
  viewRef.current = view;
  heroIdxRef.current = heroIdx;
  pdpIdxRef.current = pdpIdx;
  selectedSizeRef.current = selectedSize;
  bagRef.current = bag;
  appliedPromoRef.current = appliedPromo;
  deliveryRef.current = delivery;
  bagOpenRef.current = bagOpen;
  wishlistOpenRef.current = wishlistOpen;
  sizeModalOpenRef.current = sizeModalOpen;

  const maxBoxAr = useMemo(() => computeMaxBoxAr(products), [products]);

  const setShoeLayerRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      shoeLayerRefs.current[index] = el;
    },
    [],
  );
  const setThumbRef = useCallback(
    (index: number) => (el: HTMLButtonElement | null) => {
      thumbRefs.current[index] = el;
    },
    [],
  );
  const setInitialShoeImgRef = useCallback((el: HTMLImageElement | null) => {
    initialShoeImgRef.current = el;
  }, []);
  const setInitialThumbImgRef = useCallback(
    (index: number) => (el: HTMLImageElement | null) => {
      initialThumbImgRefs.current[index] = el;
    },
    [],
  );

  const applyTheme = useCallback((name: string, instant = false) => {
    const t = themesRef.current[name] ?? Object.values(themesRef.current)[0];
    if (!t) return;
    const root = document.documentElement;
    const themeMeta = document.querySelector('meta[name="theme-color"]');

    if (instant) root.classList.add('notr');
    for (const k of THEME_KEYS) {
      root.style.setProperty('--' + k, t[k]);
    }
    if (t.dark) root.setAttribute('data-dark', '1');
    else root.removeAttribute('data-dark');
    if (themeMeta) themeMeta.setAttribute('content', t.bgA);

    if (instant) {
      void root.offsetWidth;
      requestAnimationFrame(() => root.classList.remove('notr'));
    }
  }, []);

  const refreshStoreData = useCallback(async () => {
    try {
      setCatalogError(null);
      const [liveProducts, liveThemes, liveSizes, liveSettings] = await Promise.all([
        api.getProducts(),
        api.getThemes(),
        api.getSizes(),
        api.getSettings().catch(() => ({heroLayout: 'editorial' as HeroLayout})),
      ]);
      setHeroLayout(liveSettings.heroLayout);

      const themeMap: Record<string, ThemePalette> = {};
      for (const t of liveThemes) {
        themeMap[t.name] = {
          bgA: t.bgA,
          bgB: t.bgB,
          bgDeep: t.bgDeep,
          glow: t.glow,
          ink: t.ink,
          sub: t.sub,
          esp: t.esp,
          gold: t.gold,
          burnt: t.burnt,
          tip: t.tip,
          pale: t.pale,
          sh: t.sh,
          disc: t.disc,
          keyInk: t.keyInk,
          hexS: t.hexS,
          dark: t.dark,
        };
      }

      themesRef.current = themeMap;
      productsRef.current = liveProducts;

      setThemes(themeMap);
      setProducts(liveProducts);
      setSizes(liveSizes);

      if (liveProducts.length > 0) {
        const initIdx = Math.min(START_IDX, liveProducts.length - 1);
        setHeroIdx((cur) => (cur < liveProducts.length ? cur : initIdx));
        setGiantModel((cur) => cur || liveProducts[initIdx].model);
        setPdpIdx((cur) => (cur < liveProducts.length ? cur : 0));
      }
      setCatalogLoaded(true);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Unable to reach AERO ATELIER API server.',
      );
    }
  }, []);

  useEffect(() => {
    refreshStoreData();
    const sid = getSessionId();
    api
      .getWishlist(sid)
      .then((res) => {
        if (Array.isArray(res.items)) setWishlist(new Set(res.items));
      })
      .catch(() => {});
  }, [refreshStoreData]);

  const measureEm = useCallback((modelName: string) => {
    const el = measureRef.current;
    if (!el) return 0;
    populateMeasureHost(el, modelName);
    return el.getBoundingClientRect().width / 100;
  }, []);

  const updateGk = useCallback(
    (modelName: string, varName: '--gk' | '--pdp-gk' = '--gk') => {
      if (!refEmRef.current) refEmRef.current = measureEm('Aero Drift');
      const curEm = measureEm(modelName);
      const gk = curEm > 0 ? Math.min(1, refEmRef.current / curEm) : 1;
      document.documentElement.style.setProperty(varName, gk.toFixed(4));
    },
    [measureEm],
  );

  const positionRail = useCallback((idx: number, instant: boolean) => {
    const thumb = thumbRefs.current[idx];
    const rail = railRef.current;
    const track = trackRef.current;
    const pill = pillRef.current;
    if (!thumb || !rail || !track || !pill) return;

    const thumbCentre = thumb.offsetLeft + thumb.offsetWidth / 2;
    const targetX = thumbCentre - pill.offsetWidth / 2;

    const cs = getComputedStyle(rail);
    const viewW = rail.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const maxOff = Math.max(0, track.scrollWidth - viewW);
    const off = Math.max(0, Math.min(thumbCentre - viewW / 2, maxOff));

    if (instant || prefersReducedRef.current) {
      const prevTr = track.style.transition;
      track.style.transition = 'none';
      track.style.transform = `translateX(${-off}px)`;
      void track.offsetWidth;
      track.style.transition = prevTr;
      if (pillAnimRef.current) {
        pillAnimRef.current.cancel();
        pillAnimRef.current = null;
      }
      pill.style.transform = `translateX(${targetX}px)`;
    } else {
      track.style.transform = `translateX(${-off}px)`;
      const curM = new DOMMatrixReadOnly(getComputedStyle(pill).transform);
      const fromX = curM.m41;
      if (pillAnimRef.current) pillAnimRef.current.cancel();
      pill.style.transform = `translateX(${targetX}px)`;
      const anim = pill.animate(
        [{transform: `translateX(${fromX}px)`}, {transform: `translateX(${targetX}px)`}],
        {duration: 720, easing: 'cubic-bezier(.22,1,.36,1)'},
      );
      pillAnimRef.current = anim;
      anim.onfinish = () => {
        if (pillAnimRef.current === anim) pillAnimRef.current = null;
      };
    }
  }, []);

  const stopAutoplay = useCallback(() => {
    autoStoppedRef.current = true;
    if (autoTimerRef.current !== null) {
      clearInterval(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const swapGiantName = useCallback(
    (modelName: string, instant = false) => {
      const tok = ++nameTokRef.current;
      const giantEl = giantRef.current;
      if (!giantEl) return;

      if (instant || prefersReducedRef.current) {
        setGiantModel(modelName);
        updateGk(modelName, '--gk');
        return;
      }

      const oldChars = Array.from(giantEl.querySelectorAll<HTMLElement>('.ch'));
      const outs = oldChars.map((ch, k) => {
        const curT = getComputedStyle(ch).transform;
        ch.getAnimations().forEach((a) => a.cancel());
        return ch.animate(
          [{transform: curT && curT !== 'none' ? curT : 'translateY(0)'}, {transform: 'translateY(105%)'}],
          {duration: 280, delay: k * 14, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards'},
        );
      });

      Promise.all(outs.map((a) => a.finished.catch(() => {}))).then(() => {
        if (tok !== nameTokRef.current) return;
        flushSync(() => setGiantModel(modelName));
        updateGk(modelName, '--gk');
        Array.from(giantEl.querySelectorAll<HTMLElement>('.ch')).forEach((ch, k) => {
          ch.animate([{transform: 'translateY(105%)'}, {transform: 'translateY(0)'}], {
            duration: 760,
            delay: k * 30,
            easing: 'cubic-bezier(.16,1,.3,1)',
            fill: 'both',
          });
        });
      });
    },
    [updateGk],
  );

  const goHero = useCallback(
    (idx: number, instant = false) => {
      const list = productsRef.current;
      if (idx < 0 || idx >= list.length) return;
      if (busyRef.current && !instant) {
        queuedRef.current = idx;
        return;
      }
      if (idx === heroIdxRef.current && !instant) return;

      const prev = heroIdxRef.current;
      heroIdxRef.current = idx;
      const dir = idx > prev ? 1 : -1;
      const p = list[idx];

      setHeroIdx(idx);
      positionRail(idx, instant || prefersReducedRef.current);
      applyTheme(p.name, instant || prefersReducedRef.current);
      swapGiantName(p.model, instant || prefersReducedRef.current);
      document.title = `${p.model} — AERO ATELIER`;

      if (instant || prefersReducedRef.current) {
        setLeavingIdx(null);
        return;
      }

      busyRef.current = true;
      const oldEl = shoeLayerRefs.current[prev];
      const newEl = shoeLayerRefs.current[idx];
      if (oldEl && prev !== idx) {
        setLeavingIdx(prev);
        oldEl.getAnimations().forEach((a) => a.cancel());
        const outA = oldEl.animate(
          [
            {transform: 'translateX(0) rotate(0deg)', opacity: 1},
            {transform: `translateX(${-dir * 34}%) rotate(${-dir * 7}deg)`, opacity: 0},
          ],
          {duration: 360, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards'},
        );
        outA.finished
          .then(() => {
            setLeavingIdx((cur) => (cur === prev ? null : cur));
            outA.cancel();
          })
          .catch(() => {});
      } else {
        setLeavingIdx(null);
      }

      if (newEl) {
        newEl.getAnimations().forEach((a) => a.cancel());
        const inA = newEl.animate(
          [
            {transform: `translateX(${dir * 34}%) rotate(${dir * 7}deg)`, opacity: 0},
            {transform: 'translateX(0) rotate(0deg)', opacity: 1},
          ],
          {duration: 780, delay: 320, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both'},
        );
        inA.finished
          .then(() => {
            inA.cancel();
            busyRef.current = false;
            if (queuedRef.current !== null) {
              const next = queuedRef.current;
              queuedRef.current = null;
              if (next !== heroIdxRef.current) goHero(next);
            }
          })
          .catch(() => {
            busyRef.current = false;
          });
      } else {
        busyRef.current = false;
      }
    },
    [applyTheme, positionRail, swapGiantName],
  );

  const openPdpProduct = useCallback(
    (idx: number) => {
      const list = productsRef.current;
      if (!list.length) return;
      const safeIdx = Math.max(0, Math.min(list.length - 1, idx));
      const p = list[safeIdx];
      pdpIdxRef.current = safeIdx;
      setPdpIdx(safeIdx);
      setPdpAngle(0);
      applyTheme(p.name, false);
      updateGk(p.model, '--pdp-gk');
      if (p.sizes.length > 0 && !p.sizes.includes(selectedSizeRef.current)) {
        const fallback = p.sizes.includes('10') ? '10' : p.sizes[Math.floor(p.sizes.length / 2)];
        setSelectedSize(fallback);
      }
      setViewState('pdp');
    },
    [applyTheme, updateGk],
  );

  const handleApplyPromoCode = useCallback(async (code: string) => {
    setPromoError(null);
    setPromoLoading(true);
    try {
      const sub = bagRef.current.reduce((sum, item) => {
        const p = productsRef.current.find((x) => x.num === item.num);
        return sum + (p ? p.price * item.qty : 0);
      }, 0);
      const res = await api.validatePromo(code, sub);
      setAppliedPromo(res);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err instanceof Error ? err.message : 'Invalid promo code');
    } finally {
      setPromoLoading(false);
    }
  }, []);

  const triggerOrderConfirmation = useCallback((orderNum: string, earned: number) => {
    if (confTimerRef.current) clearTimeout(confTimerRef.current);
    setLastOrderNumber(orderNum);
    setConfAuthorizing(true);
    confTimerRef.current = window.setTimeout(() => {
      setEarnedPoints(earned);
      setPoints((pt) => pt + earned);
      setConfAuthorizing(false);
    }, prefersReducedRef.current ? 50 : 650);
  }, []);

  const handleAuthorizeOrder = useCallback(async () => {
    if (bagRef.current.length === 0) return;
    if (!customerName.trim() || !customerAddress.trim()) {
      setOrderError('Please enter your full name and shipping address.');
      return;
    }
    setOrderError(null);
    setOrderSubmitting(true);
    try {
      const created = await api.createOrder({
        customerName: customerName.trim(),
        customerAddress: customerAddress.trim(),
        delivery: deliveryRef.current,
        payRail,
        promoCode: appliedPromoRef.current?.code ?? null,
        items: bagRef.current.map((i) => ({num: i.num, size: i.size, qty: i.qty})),
      });
      setViewState('confirmed');
      triggerOrderConfirmation(created.orderNumber, created.earnedPoints);
      refreshStoreData();
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Order authorization failed');
    } finally {
      setOrderSubmitting(false);
    }
  }, [customerAddress, customerName, payRail, refreshStoreData, triggerOrderConfirmation]);

  const setView = useCallback(
    (nextView: AppView, opts: {syncHero?: boolean; instant?: boolean} = {}) => {
      const prevView = viewRef.current;
      const list = productsRef.current;
      if (list.length > 0) {
        if (nextView === 'pdp' && prevView === 'hero' && opts.syncHero !== false) {
          const idx = Math.min(heroIdxRef.current, list.length - 1);
          const p = list[idx];
          pdpIdxRef.current = idx;
          setPdpIdx(idx);
          setPdpAngle(0);
          applyTheme(p.name, Boolean(opts.instant));
          updateGk(p.model, '--pdp-gk');
          if (p.sizes.length > 0 && !p.sizes.includes(selectedSizeRef.current)) {
            const fallback = p.sizes.includes('10') ? '10' : p.sizes[Math.floor(p.sizes.length / 2)];
            setSelectedSize(fallback);
          }
        } else if (nextView === 'pdp') {
          const p = list[Math.min(pdpIdxRef.current, list.length - 1)];
          applyTheme(p.name, Boolean(opts.instant));
          updateGk(p.model, '--pdp-gk');
        }
      }

      setViewState(nextView);
      const nextPath = pathForView(nextView);
      if (nextPath && typeof window !== 'undefined' && window.location.pathname !== nextPath) {
        window.history.pushState({view: nextView}, '', nextPath);
      }

      if (nextView === 'hero' && list.length > 0) {
        applyTheme(list[Math.min(heroIdxRef.current, list.length - 1)].name, Boolean(opts.instant));
        requestAnimationFrame(() => positionRail(heroIdxRef.current, true));
      } else {
        stopAutoplay();
      }
    },
    [applyTheme, positionRail, stopAutoplay, updateGk],
  );

  const commitAddToBag = useCallback((product: Product, size: string) => {
    setBag((prev) => {
      const existing = prev.find((i) => i.num === product.num && i.size === size);
      if (existing) {
        return prev.map((i) =>
          i.num === product.num && i.size === size ? {...i, qty: i.qty + 1} : i,
        );
      }
      return [...prev, {num: product.num, size, qty: 1}];
    });
    if (!prefersReducedRef.current) {
      document.getElementById('btn-bag-open')?.animate(
        [{transform: 'scale(1)'}, {transform: 'scale(1.12)', offset: 0.45}, {transform: 'scale(1)'}],
        {duration: 420},
      );
      bKeyRef.current?.animate(
        [{transform: 'scale(1)'}, {transform: 'scale(1.25, 0.82)', offset: 0.35}, {transform: 'scale(1)'}],
        {duration: 460},
      );
    }
  }, []);

  const addToBag = useCallback(
    (product: Product, size: string, sourceRect?: DOMRect | null) => {
      const bagBtn =
        viewRef.current === 'hero' && !wishlistOpenRef.current
          ? bKeyRef.current
          : document.getElementById('btn-bag-open');
      if (prefersReducedRef.current || !sourceRect || !bagBtn) {
        commitAddToBag(product, size);
        return;
      }
      const kRect = bagBtn.getBoundingClientRect();
      const id = ++flyerIdRef.current;
      setFlyers((prev) => [
        ...prev,
        {
          id,
          product,
          startRect: {
            left: sourceRect.left,
            top: sourceRect.top,
            width: sourceRect.width,
            height: sourceRect.height,
          },
          endCenter: {
            x: kRect.left + kRect.width / 2,
            y: kRect.top + kRect.height / 2,
          },
        },
      ]);
      pendingFlyerSizeRef.current.set(id, size);
    },
    [commitAddToBag],
  );

  const handleFlyerLand = useCallback(
    (id: number, product: Product) => {
      const sz = pendingFlyerSizeRef.current.get(id) ?? selectedSizeRef.current;
      pendingFlyerSizeRef.current.delete(id);
      setFlyers((prev) => prev.filter((f) => f.id !== id));
      commitAddToBag(product, sz);
    },
    [commitAddToBag],
  );

  const toggleWishlist = useCallback((num: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
    api
      .toggleWishlist(getSessionId(), num)
      .then((res) => {
        if (Array.isArray(res.items)) setWishlist(new Set(res.items));
      })
      .catch(() => {});
    if (!prefersReducedRef.current && viewRef.current === 'hero') {
      yKeyRef.current?.animate(
        [{transform: 'scale(1)'}, {transform: 'scale(1.2,0.86)', offset: 0.35}, {transform: 'scale(1)'}],
        {duration: 400},
      );
    }
  }, []);

  // Initialize hero stage, parallax rAF, wheel, keyboard, touch & resize once catalog loads
  useEffect(() => {
    if (!catalogLoaded || productsRef.current.length === 0) return;

    let disposed = false;
    document.documentElement.style.setProperty('--boxAr', maxBoxAr.toFixed(6));

    const smallMQ = window.matchMedia(SMALL_MQ_QUERY);
    const fineMQ = window.matchMedia(FINE_MQ_QUERY);
    const rmMQ = window.matchMedia(RM_MQ_QUERY);

    const startAutoplay = () => {
      if (autoStoppedRef.current || prefersReducedRef.current || autoTimerRef.current !== null) {
        return;
      }
      autoTimerRef.current = window.setInterval(() => {
        if (
          viewRef.current === 'hero' &&
          !sizeModalOpenRef.current &&
          !bagOpenRef.current &&
          !wishlistOpenRef.current &&
          !busyRef.current
        ) {
          const count = Math.min(12, productsRef.current.length);
          if (count > 1) goHero((heroIdxRef.current + 1) % count);
        }
      }, 4200);
    };

    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    let rafId = 0;
    const stageEl = stageRef.current;
    const pxEls = stageEl ? Array.from(stageEl.querySelectorAll<HTMLElement>('.px')) : [];

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onPointerReset = () => {
      tx = 0;
      ty = 0;
    };
    if (fineMQ.matches) {
      window.addEventListener('pointermove', onPointerMove, {passive: true});
      document.addEventListener('pointerleave', onPointerReset);
      window.addEventListener('blur', onPointerReset);
    }

    const tick = (now: number) => {
      if (!prefersReducedRef.current && viewRef.current === 'hero') {
        const small = smallMQ.matches;
        const u = small
          ? Math.min(window.innerWidth / 430, window.innerHeight / 860)
          : Math.min(window.innerWidth / 1440, window.innerHeight / 900);
        mx += (tx - mx) * 0.07;
        my += (ty - my) * 0.07;

        if (!small) {
          for (const el of pxEls) {
            const d = Number(el.dataset.d) || 0;
            el.style.translate = `${(-mx * d * u).toFixed(2)}px ${(-my * d * 0.6 * u).toFixed(2)}px`;
          }
        } else {
          for (const el of pxEls) {
            el.style.translate = '';
          }
        }

        const bob = floatOnRef.current ? Math.sin(((now - floatStartRef.current) / 4200) * Math.PI * 2) : 0;
        if (shoeFloatRef.current) {
          shoeFloatRef.current.style.transform = small
            ? `translate3d(0px, ${(bob * -5 * u).toFixed(2)}px, 0)`
            : `translate3d(${(mx * 8 * u).toFixed(2)}px, ${(bob * -7 * u).toFixed(2)}px, 0)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = '';
          shadowRef.current.style.scale = `${(1 + bob * 0.05).toFixed(4)} 1`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    let lastStep = 0;
    const onWheel = (e: WheelEvent) => {
      if (
        viewRef.current !== 'hero' ||
        smallMQ.matches ||
        sizeModalOpenRef.current ||
        bagOpenRef.current ||
        wishlistOpenRef.current
      ) {
        return;
      }
      e.preventDefault();
      stopAutoplay();
      const now = performance.now();
      if (now - lastStep < 650) return;
      const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(raw) < 6) return;
      lastStep = now;
      goHero(
        Math.max(
          0,
          Math.min(productsRef.current.length - 1, heroIdxRef.current + (raw > 0 ? 1 : -1)),
        ),
      );
    };
    window.addEventListener('wheel', onWheel, {passive: false});

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT'
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setSizeModalOpen(false);
        setBagOpen(false);
        setWishlistOpen(false);
        return;
      }
      if (viewRef.current === 'hero' && productsRef.current.length > 0) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stopAutoplay();
          goHero(Math.max(0, heroIdxRef.current - 1));
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stopAutoplay();
          goHero(Math.min(productsRef.current.length - 1, heroIdxRef.current + 1));
        } else if (e.key === 'x' || e.key === 'X') {
          e.preventDefault();
          stopAutoplay();
          setSizeModalOpen((o) => !o);
        } else if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          stopAutoplay();
          toggleWishlist(productsRef.current[heroIdxRef.current].num);
        } else if (e.key === 'b' || e.key === 'B') {
          e.preventDefault();
          stopAutoplay();
          addToBag(
            productsRef.current[heroIdxRef.current],
            selectedSizeRef.current,
            shoeWrapRef.current?.getBoundingClientRect() ?? null,
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let tStartX = 0;
    let tStartY = 0;
    let tActive = false;
    const onTouchStart = (e: TouchEvent) => {
      if (viewRef.current !== 'hero' || e.touches.length !== 1) return;
      tStartX = e.touches[0].clientX;
      tStartY = e.touches[0].clientY;
      tActive = true;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (viewRef.current !== 'hero' || !tActive || !e.changedTouches.length) return;
      tActive = false;
      const dx = e.changedTouches[0].clientX - tStartX;
      const dy = e.changedTouches[0].clientY - tStartY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stopAutoplay();
        goHero(
          Math.max(
            0,
            Math.min(productsRef.current.length - 1, heroIdxRef.current + (dx < 0 ? 1 : -1)),
          ),
        );
      }
    };
    stageEl?.addEventListener('touchstart', onTouchStart, {passive: true});
    stageEl?.addEventListener('touchend', onTouchEnd, {passive: true});

    const onResize = () => {
      if (!productsRef.current.length) return;
      refEmRef.current = measureEm('Aero Drift');
      updateGk(productsRef.current[heroIdxRef.current].model, '--gk');
      positionRail(heroIdxRef.current, true);
    };
    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedRef.current = e.matches;
      if (e.matches) stopAutoplay();
    };
    window.addEventListener('resize', onResize, {passive: true});
    const onPopState = () => {
      const target = viewFromPath(window.location.pathname);
      setViewState(target);
      if (target === 'hero' && productsRef.current.length > 0) {
        applyTheme(productsRef.current[Math.min(heroIdxRef.current, productsRef.current.length - 1)].name, true);
        requestAnimationFrame(() => positionRail(heroIdxRef.current, true));
      } else {
        stopAutoplay();
      }
    };
    window.addEventListener('popstate', onPopState);
    smallMQ.addEventListener('change', onResize);
    rmMQ.addEventListener('change', onReducedMotionChange);

    let introRan = false;
    const runIntro = () => {
      if (disposed || introRan || productsRef.current.length === 0) return;
      introRan = true;

      const initIdx = Math.min(START_IDX, productsRef.current.length - 1);
      const p = productsRef.current[initIdx];
      refEmRef.current = measureEm('Aero Drift');
      updateGk(p.model, '--gk');
      applyTheme(p.name, true);
      positionRail(initIdx, true);

      flushSync(() => setIsPreIntro(false));

      if (prefersReducedRef.current) {
        floatOnRef.current = true;
        floatStartRef.current = performance.now();
        return;
      }

      const chars = giantRef.current ? Array.from(giantRef.current.querySelectorAll<HTMLElement>('.ch')) : [];
      chars.forEach((ch, k) => {
        ch.animate([{transform: 'translateY(105%)'}, {transform: 'translateY(0)'}], {
          duration: 920,
          delay: 80 + k * 42,
          easing: 'cubic-bezier(.16,1,.3,1)',
          fill: 'backwards',
        });
      });

      shoeLayerRefs.current[initIdx]?.animate(
        [
          {opacity: 0, transform: 'translateY(-14%) scale(.94) rotate(-4deg)'},
          {opacity: 1, offset: 0.35},
          {opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)'},
        ],
        {duration: 1350, delay: 300, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards'},
      );

      window.setTimeout(() => {
        if (disposed) return;
        floatOnRef.current = true;
        floatStartRef.current = performance.now();
        startAutoplay();
      }, 1450);
    };

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    const timeout900 = new Promise<void>((res) => setTimeout(res, 900));
    Promise.race([fontsReady, timeout900]).then(runIntro);

    return () => {
      disposed = true;
      if (confTimerRef.current) clearTimeout(confTimerRef.current);
      if (autoTimerRef.current !== null) clearInterval(autoTimerRef.current);
      cancelAnimationFrame(rafId);

      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      stageEl?.removeEventListener('touchstart', onTouchStart);
      stageEl?.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerReset);
      window.removeEventListener('blur', onPointerReset);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('popstate', onPopState);
      smallMQ.removeEventListener('change', onResize);
      rmMQ.removeEventListener('change', onReducedMotionChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogLoaded]);

  if (!catalogLoaded) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-[#1c1917] text-[#f5efe6] p-6">
        <div className="text-center max-w-md">
          <div className="font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.2em] opacity-70">
            AERO ATELIER // LIVE STOREFRONT
          </div>
          {catalogError ? (
            <>
              <h1 className="mt-3 text-2xl font-black tracking-tight">Unable to connect to API</h1>
              <p className="mt-2 text-sm opacity-75">{catalogError}</p>
              <button
                type="button"
                onClick={refreshStoreData}
                className="mt-5 border-0 rounded-full bg-[#f6a35c] text-[#2a1a14] font-[family-name:var(--mono)] text-xs font-extrabold tracking-[0.1em] py-2.5 px-5 cursor-pointer"
              >
                RETRY CONNECTION
              </button>
            </>
          ) : (
            <div className="mt-3 text-lg font-bold tracking-tight opacity-90">
              Loading catalog &amp; 3D silhouettes...
            </div>
          )}
        </div>
      </div>
    );
  }

  const bagCount = bag.reduce((s, i) => s + i.qty, 0);
  const bagSubtotal = bag.reduce((sum, item) => {
    const p = products.find((x) => x.num === item.num);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);

  const activeHeroProd = products[heroIdx] ?? products[0];
  const activePdpProd = products[pdpIdx] ?? products[0];
  const modalProduct = view === 'pdp' ? activePdpProd : activeHeroProd;

  return (
    <>
      <HexSymbolDefs />

      {/* Living Atmospheric Canvas */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none bg-[radial-gradient(60%_38%_at_50%_0%,color-mix(in_srgb,var(--bgDeep)_28%,transparent),color-mix(in_srgb,var(--bgDeep)_0%,transparent)_70%),radial-gradient(75%_24%_at_50%_60%,color-mix(in_srgb,var(--glow)_55%,transparent),color-mix(in_srgb,var(--glow)_0%,transparent)_75%),linear-gradient(180deg,var(--bgA)_0%,color-mix(in_oklab,var(--bgA)_88%,var(--bgB))_22%,color-mix(in_oklab,var(--bgA)_60%,var(--bgB))_40%,color-mix(in_oklab,var(--bgA)_18%,var(--bgB))_52%,var(--bgB)_58%,color-mix(in_oklab,var(--bgA)_35%,var(--bgB))_68%,color-mix(in_oklab,var(--bgA)_75%,var(--bgB))_82%,color-mix(in_oklab,var(--bgA)_92%,var(--bgDeep))_100%)] after:content-[''] after:absolute after:inset-0 after:opacity-[0.032] after:[background-image:repeating-radial-gradient(circle_at_0_0,transparent_0,currentColor_1px,transparent_2px)] after:[background-size:6px_6px] after:mix-blend-overlay"
      />

      {view !== 'admin' && (
        <ConsoleBar
          view={view}
          heroLayout={heroLayout}
          wishCount={wishlist.size}
          bagCount={bagCount}
          onSelectView={(v) => setView(v)}
          onOpenWishlist={() => {
            setBagOpen(false);
            setWishlistOpen(true);
          }}
          onOpenBag={() => {
            setWishlistOpen(false);
            setBagOpen(true);
          }}
        />
      )}

      {activeHeroProd && (
        <HeroView
          active={view === 'hero'}
          heroLayout={heroLayout}
          products={products}
          themes={themes}
          maxBoxAr={maxBoxAr}
          isPreIntro={isPreIntro}
          activeIdx={heroIdx}
          leavingIdx={leavingIdx}
          giantModel={giantModel || activeHeroProd.model}
          points={points}
          isSaved={wishlist.has(activeHeroProd.num)}
          bagCount={bagCount}
          bagSubtotal={bagSubtotal}
          stageRef={stageRef}
          headerRef={headerRef}
          specPanelRef={specPanelRef}
          giantRef={giantRef}
          shadowRef={shadowRef}
          shoeWrapRef={shoeWrapRef}
          shoeFloatRef={shoeFloatRef}
          silStripRef={silStripRef}
          prevBtnRef={prevBtnRef}
          nextBtnRef={nextBtnRef}
          railRef={railRef}
          trackRef={trackRef}
          pillRef={pillRef}
          descRef={descRef}
          shipRef={shipRef}
          yKeyRef={yKeyRef}
          bKeyRef={bKeyRef}
          setShoeLayerRef={setShoeLayerRef}
          setThumbRef={setThumbRef}
          setInitialShoeImgRef={setInitialShoeImgRef}
          setInitialThumbImgRef={setInitialThumbImgRef}
          onSelectThumb={(idx) => {
            stopAutoplay();
            goHero(idx);
          }}
          onStep={(dir) => {
            stopAutoplay();
            goHero(Math.max(0, Math.min(productsRef.current.length - 1, heroIdxRef.current + dir)));
          }}
          onJumpCategory={(cat: FootwearCategory) => {
            stopAutoplay();
            const list = productsRef.current;
            const targetIdx =
              cat === 'Sneakers'
                ? Math.min(START_IDX, list.length - 1)
                : list.findIndex((item) => item.cat === cat);
            if (targetIdx >= 0) goHero(targetIdx);
          }}
          onOpenArchive={() => {
            stopAutoplay();
            setView('archive');
          }}
          onOpenSizeGuide={() => {
            stopAutoplay();
            setSizeModalOpen(true);
          }}
          onInspect={() => {
            stopAutoplay();
            openPdpProduct(heroIdxRef.current);
          }}
          onToggleWishlist={() => {
            stopAutoplay();
            toggleWishlist(activeHeroProd.num);
          }}
          onAddToBag={() => {
            stopAutoplay();
            addToBag(
              activeHeroProd,
              selectedSizeRef.current,
              shoeWrapRef.current?.getBoundingClientRect() ?? null,
            );
          }}
          onInteractionStart={stopAutoplay}
        />
      )}

      <ArchiveView
        active={view === 'archive'}
        products={products}
        themes={themes}
        sizes={sizes}
        scrollRef={archiveScrollRef}
        filters={archiveFilters}
        selectedSize={selectedSize}
        onUpdateFilters={(patch) => setArchiveFilters((prev) => ({...prev, ...patch}))}
        onResetFilters={() => {
          setArchiveFilters(DEFAULT_FILTERS);
          if (productsRef.current.length > 0) {
            applyTheme(
              productsRef.current[Math.min(heroIdxRef.current, productsRef.current.length - 1)].name,
            );
          }
        }}
        onPreviewTheme={(themeName) => applyTheme(themeName)}
        onInspectProduct={(idx) => openPdpProduct(idx)}
        onQuickAdd={(product, size, rect) => addToBag(product, size, rect)}
      />

      {activePdpProd && (
        <PdpView
          active={view === 'pdp'}
          products={products}
          themes={themes}
          sizes={sizes}
          productIdx={pdpIdx}
          angle={pdpAngle}
          selectedSize={selectedSize}
          isSaved={wishlist.has(activePdpProd.num)}
          onBackToArchive={() => setView('archive')}
          onChangeAngle={setPdpAngle}
          onSelectProduct={(idx) => openPdpProduct(idx)}
          onSelectSize={(us) => setSelectedSize(us)}
          onToggleWishlist={toggleWishlist}
          onAddToBag={(product, size, rect) => addToBag(product, size, rect)}
        />
      )}

      <AdminDashboard
        active={view === 'admin'}
        sizes={sizes}
        heroLayout={heroLayout}
        onChangeHeroLayout={(layout) => setHeroLayout(layout)}
        onOpenStorefront={() => setView('hero')}
        onDataChanged={refreshStoreData}
        onPreviewTheme={(themeName) => applyTheme(themeName)}
      />

      <VaultDrawer
        isOpen={bagOpen}
        products={products}
        bag={bag}
        appliedPromo={appliedPromo}
        promoError={promoError}
        promoLoading={promoLoading}
        selectedSize={selectedSize}
        onClose={() => setBagOpen(false)}
        onApplyPromoCode={handleApplyPromoCode}
        onClearPromo={() => {
          setAppliedPromo(null);
          setPromoError(null);
        }}
        onUpdateQty={(idx, delta) => {
          setBag((prev) =>
            prev
              .map((item, i) => (i === idx ? {...item, qty: item.qty + delta} : item))
              .filter((item) => item.qty > 0),
          );
        }}
        onRemove={(idx) => setBag((prev) => prev.filter((_, i) => i !== idx))}
        onExploreArchive={() => {
          setBagOpen(false);
          setView('archive');
        }}
        onProceed={() => {
          if (bag.length > 0) {
            setBagOpen(false);
            setOrderError(null);
            setView('checkout');
          }
        }}
      />

      <WishlistDrawer
        isOpen={wishlistOpen}
        products={products}
        wishlist={wishlist}
        selectedSize={selectedSize}
        onClose={() => setWishlistOpen(false)}
        onRemove={(num) => toggleWishlist(num)}
        onMoveToBag={(product, size, rect) => {
          addToBag(product, size, rect);
          toggleWishlist(product.num);
        }}
        onInspectProduct={(idx) => openPdpProduct(idx)}
        onExploreArchive={() => {
          setWishlistOpen(false);
          setView('archive');
        }}
      />

      <CheckoutView
        active={view === 'checkout'}
        products={products}
        bag={bag}
        appliedPromo={appliedPromo}
        delivery={delivery}
        payRail={payRail}
        customerName={customerName}
        customerAddress={customerAddress}
        submitting={orderSubmitting}
        orderError={orderError}
        onBackToBag={() => {
          setView('archive');
          setBagOpen(true);
        }}
        onSelectDelivery={setDelivery}
        onSelectPayRail={setPayRail}
        onUpdateAddress={(name, addr) => {
          setCustomerName(name);
          setCustomerAddress(addr);
        }}
        onAuthorizePay={handleAuthorizeOrder}
      />

      <ConfirmedView
        active={view === 'confirmed'}
        products={products}
        authorizing={confAuthorizing}
        orderNumber={lastOrderNumber}
        bag={bag}
        delivery={delivery}
        customerName={customerName}
        earnedPoints={earnedPoints}
        onReturnHero={() => {
          setBag([]);
          setAppliedPromo(null);
          setView('hero');
        }}
        onExploreArchive={() => {
          setBag([]);
          setAppliedPromo(null);
          setView('archive');
        }}
      />

      {modalProduct && (
        <SizeGuideModal
          isOpen={sizeModalOpen}
          product={modalProduct}
          sizes={sizes}
          selectedSize={selectedSize}
          onSelectSize={(us) => setSelectedSize(us)}
          onClose={() => setSizeModalOpen(false)}
        />
      )}

      <div
        ref={measureRef}
        aria-hidden="true"
        className="fixed -left-[9999px] -top-[9999px] invisible pointer-events-none font-['SG',system-ui,sans-serif] text-[100px] font-black tracking-[-0.05em] leading-none whitespace-nowrap flex"
      />

      {flyers.map((flyer) => (
        <BagFlyer key={flyer.id} flyer={flyer} maxBoxAr={maxBoxAr} onLand={handleFlyerLand} />
      ))}
    </>
  );
}
