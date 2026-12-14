import {
  Boxes,
  ExternalLink,
  LayoutGrid,
  LayoutTemplate,
  Package,
  Palette,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Tag,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useMemo, useRef, useState} from 'react';
import type {HeroLayout, ThemeRecord} from '../../api/client';
import type {Product} from '../../data/shoes';
import {ADMIN_UI} from './shared';

export interface CommandItem {
  id: string;
  group: 'Navigation' | 'Actions' | 'Silhouettes' | 'Themes' | 'Hero Layouts';
  label: string;
  meta?: string;
  swatch?: string;
  icon: typeof Search;
  run: () => void;
}

interface AdminCommandPaletteProps {
  open: boolean;
  products: readonly Product[];
  themes: readonly ThemeRecord[];
  onClose: () => void;
  onNavigate: (tab: 'overview' | 'products' | 'inventory' | 'orders' | 'promos' | 'themes' | 'layout') => void;
  onInspectProduct: (p: Product) => void;
  onApplyTheme: (name: string | null) => void;
  onSelectHeroLayout: (layout: HeroLayout) => void;
  onCreateProduct: () => void;
  onSync: () => void;
  onOpenStorefront: () => void;
}

export function AdminCommandPalette({
  open,
  products,
  themes,
  onClose,
  onNavigate,
  onInspectProduct,
  onApplyTheme,
  onSelectHeroLayout,
  onCreateProduct,
  onSync,
  onOpenStorefront,
}: AdminCommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const allItems = useMemo<CommandItem[]>(() => {
    const nav: CommandItem[] = [
      {id: 'nav-overview', group: 'Navigation', label: 'Go to Overview', icon: LayoutGrid, run: () => onNavigate('overview')},
      {id: 'nav-products', group: 'Navigation', label: 'Go to Products', meta: `${products.length}`, icon: Package, run: () => onNavigate('products')},
      {id: 'nav-inventory', group: 'Navigation', label: 'Go to Inventory Matrix', icon: Boxes, run: () => onNavigate('inventory')},
      {id: 'nav-orders', group: 'Navigation', label: 'Go to Orders Dispatch', icon: Receipt, run: () => onNavigate('orders')},
      {id: 'nav-promos', group: 'Navigation', label: 'Go to Promos', icon: Tag, run: () => onNavigate('promos')},
      {id: 'nav-themes', group: 'Navigation', label: 'Go to Themes', icon: Palette, run: () => onNavigate('themes')},
      {id: 'nav-layout', group: 'Navigation', label: 'Go to Hero Layout', icon: LayoutTemplate, run: () => onNavigate('layout')},
    ];

    const actions: CommandItem[] = [
      {id: 'act-new', group: 'Actions', label: 'Create New Silhouette', icon: Plus, run: onCreateProduct},
      {id: 'act-sync', group: 'Actions', label: 'Sync Live Database', icon: RefreshCw, run: onSync},
      {id: 'act-store', group: 'Actions', label: 'Open Live Storefront', icon: ExternalLink, run: onOpenStorefront},
      {id: 'act-reset-theme', group: 'Actions', label: 'Reset Default Dark Admin Theme', icon: Palette, run: () => onApplyTheme(null)},
    ];

    const layouts: CommandItem[] = [
      {id: 'lay-ed', group: 'Hero Layouts', label: 'Activate Hero: Editorial Telemetry', icon: LayoutTemplate, run: () => onSelectHeroLayout('editorial')},
      {id: 'lay-min', group: 'Hero Layouts', label: 'Activate Hero: Minimal Flagship (Concept A)', icon: LayoutTemplate, run: () => onSelectHeroLayout('minimal')},
      {id: 'lay-sp', group: 'Hero Layouts', label: 'Activate Hero: Spatial Studio (Concept C)', icon: LayoutTemplate, run: () => onSelectHeroLayout('spatial')},
    ];

    const prods: CommandItem[] = products.map((p) => ({
      id: `prod-${p.num}`,
      group: 'Silhouettes',
      label: `#${p.num} ${p.model}`,
      meta: `${p.cat} · ${p.name} · $${p.price}`,
      icon: Package,
      run: () => onInspectProduct(p),
    }));

    const themeItems: CommandItem[] = themes.map((t) => ({
      id: `theme-${t.name}`,
      group: 'Themes',
      label: `Apply Theme: ${t.name}`,
      meta: t.dark ? 'Dark palette' : 'Light palette',
      swatch: `linear-gradient(135deg, ${t.bgA}, ${t.bgB})`,
      icon: Palette,
      run: () => onApplyTheme(t.name),
    }));

    return [...actions, ...nav, ...prods, ...themeItems, ...layouts];
  }, [
    onApplyTheme,
    onCreateProduct,
    onInspectProduct,
    onNavigate,
    onOpenStorefront,
    onSelectHeroLayout,
    onSync,
    products,
    themes,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 14);
    return allItems
      .filter((it) => `${it.label} ${it.meta ?? ''} ${it.group}`.toLowerCase().includes(q))
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const execute = (item?: CommandItem) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{opacity: 0}}
          animate={{opacity: 1}}
          exit={{opacity: 0}}
          transition={{duration: 0.14}}
          onClick={onClose}
          className="fixed inset-0 z-130 bg-black/55 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
        >
          <motion.div
            initial={{opacity: 0, scale: 0.96, y: -8}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.96, y: -6}}
            transition={{duration: 0.16, ease: [0.22, 1, 0.36, 1]}}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(580px,100%)] rounded-2xl bg-[var(--adm-card)] border border-[var(--adm-border)] shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden flex flex-col"
          >
            {/* Search Input */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--adm-border)]">
              <Search className="w-4 h-4 text-[var(--adm-accent)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    execute(filtered[activeIndex]);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    onClose();
                  }
                }}
                placeholder="Type a command, silhouette, theme, or layout..."
                className="flex-1 bg-transparent border-0 outline-none text-[var(--adm-ink)] placeholder:text-[var(--adm-subtle)] text-sm font-medium font-[inherit]"
              />
              <kbd className="font-[family-name:var(--mono)] text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--adm-surface-alt)] border border-[var(--adm-border)] text-[var(--adm-subtle)]">
                ESC
              </kbd>
            </div>

            {/* Results List */}
            <div className={`max-h-[360px] overflow-y-auto p-2 ${ADMIN_UI.scrollList}`}>
              {filtered.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--adm-subtle)]">
                  No matching commands or silhouettes
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const isAct = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => execute(item)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border-0 text-left cursor-pointer transition-colors ${
                        isAct
                          ? 'bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]'
                          : 'bg-transparent text-[var(--adm-ink)] hover:bg-[var(--adm-hover)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        {item.swatch ? (
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{background: item.swatch}}
                          />
                        ) : (
                          <Icon className="w-4 h-4 shrink-0 opacity-85" />
                        )}
                        <span className="text-[13px] font-semibold truncate">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        {item.meta && (
                          <span className="font-[family-name:var(--mono)] text-[10.5px] text-[var(--adm-subtle)]">
                            {item.meta}
                          </span>
                        )}
                        <span className="font-[family-name:var(--mono)] text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--adm-surface-alt)] text-[var(--adm-subtle)]">
                          {item.group}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2 border-t border-[var(--adm-border-subtle)] flex items-center justify-between text-[10.5px] font-[family-name:var(--mono)] text-[var(--adm-subtle)]">
              <span>↑↓ Navigate · ↵ Select</span>
              <span>AERO ATELIER COMMAND</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
