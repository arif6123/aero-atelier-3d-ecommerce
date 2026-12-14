import {ExternalLink, Plus, Search, Sparkles, Upload, X} from 'lucide-react';
import {memo, useMemo, useState} from 'react';
import type {HeroLayout, OrderRecord, OrderStatus, PromoRecord, ThemeRecord} from '../../api/client';
import type {FootwearCategory, Product, ProductGender, ShoeSize} from '../../data/shoes';
import {
  ADMIN_UI,
  CATEGORIES,
  DEFAULT_THEME_FORM,
  GENDERS,
  HERO_LAYOUT_CARDS,
  ORDER_STATUSES,
  STATUS_STYLE,
} from './shared';

/* ── INVENTORY TAB ─────────────────────────────────────────────────── */
export const AdminInventoryTab = memo(function AdminInventoryTab({
  products,
  sizes,
  invProdId,
  invDraft,
  savingInv,
  onSelectProduct,
  onChangeStock,
  onSetAll12,
  onSave,
}: {
  products: readonly Product[];
  sizes: readonly ShoeSize[];
  invProdId: string;
  invDraft: Record<string, number>;
  savingInv: boolean;
  onSelectProduct: (idOrNum: string) => void;
  onChangeStock: (us: string, val: number) => void;
  onSetAll12: () => void;
  onSave: () => void;
}) {
  return (
    <div className={`${ADMIN_UI.card} w-full h-full flex flex-col p-0 overflow-hidden min-h-0`}>
      <div className="px-6 py-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-4 flex-wrap shrink-0">
        <div>
          <h2 className="m-0 text-base font-bold text-[var(--adm-ink)]">Size Stock Matrix</h2>
          <p className="m-0 text-xs text-[var(--adm-subtle)] mt-0.5">
            Bulk adjust per-size inventory for any silhouette
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={invProdId}
            onChange={(e) => onSelectProduct(e.target.value)}
            className={`${ADMIN_UI.input} w-auto min-w-[280px]`}
          >
            {products.map((p) => (
              <option key={p.num} value={p.id || p.num} className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                #{p.num} · {p.model} ({p.name}) — {p.totalStock ?? 0} units
              </option>
            ))}
          </select>
          <button type="button" onClick={onSetAll12} className={ADMIN_UI.btnGhost}>
            Set All 12
          </button>
          <button
            type="button"
            disabled={savingInv}
            onClick={onSave}
            className={ADMIN_UI.btnPrimary}
          >
            {savingInv ? 'Saving...' : 'Save Stock'}
          </button>
        </div>
      </div>

      <div className={`flex-1 min-h-0 overflow-y-auto p-6 ${ADMIN_UI.scrollList}`}>
        <div className="grid grid-cols-4 xl:grid-cols-6 gap-3.5 max-[900px]:grid-cols-2">
          {sizes.map((sz) => {
            const val = invDraft[sz.us] ?? 0;
            return (
              <div
                key={sz.us}
                className="rounded-xl border border-[var(--adm-border)] p-4 bg-[var(--adm-input)] flex flex-col gap-2"
              >
                <div className="flex items-baseline justify-between">
                  <strong className="font-[family-name:var(--mono)] text-sm text-[var(--adm-ink)]">
                    US {sz.us}
                  </strong>
                  <span className="font-[family-name:var(--mono)] text-[10px] text-[var(--adm-subtle)]">
                    EU {sz.eu} · {sz.cm}cm
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={val}
                  onChange={(e) => onChangeStock(sz.us, Number(e.target.value))}
                  className={ADMIN_UI.input}
                />
                <div
                  className={`font-[family-name:var(--mono)] text-[10px] font-bold ${
                    val === 0
                      ? 'text-red-500'
                      : val <= 4
                        ? 'text-amber-500'
                        : 'text-emerald-500'
                  }`}
                >
                  {val === 0 ? 'OUT OF STOCK' : val <= 4 ? `LOW (${val} LEFT)` : 'IN STOCK'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

/* ── ORDERS TAB ────────────────────────────────────────────────────── */
export const AdminOrdersTab = memo(function AdminOrdersTab({
  orders,
  onUpdateStatus,
}: {
  orders: readonly OrderRecord[];
  onUpdateStatus: (id: string, status: OrderStatus) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
      if (q && !`${o.orderNumber} ${o.customerName} ${o.customerAddress}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [orders, query, statusFilter]);

  return (
    <div className="w-full h-full flex flex-col gap-4 min-h-0">
      <div className="flex items-center justify-between gap-3 flex-wrap shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['ALL', ...ORDER_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`border rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                statusFilter === st
                  ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-ink)] border-[var(--adm-accent)]'
                  : 'bg-[var(--adm-surface-alt)] text-[var(--adm-muted)] border-[var(--adm-border)] hover:text-[var(--adm-ink)]'
              }`}
            >
              {st === 'ALL' ? `All Orders (${orders.length})` : st.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="relative w-[280px]">
          <Search className="w-3.5 h-3.5 text-[var(--adm-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search order #, customer..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${ADMIN_UI.input} pl-8`}
          />
        </div>
      </div>

      <div className={`${ADMIN_UI.card} flex-1 min-h-0 p-0 flex flex-col overflow-hidden`}>
        <div className={`flex-1 min-h-0 overflow-y-auto overflow-x-auto ${ADMIN_UI.scrollList}`}>
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="sticky top-0 z-10 bg-[var(--adm-card)]">
              <tr className="border-b border-[var(--adm-border)] text-[11px] font-semibold text-[var(--adm-subtle)]">
                <th className="py-3 pl-5 pr-3">Order #</th>
                <th className="py-3 px-3">Customer &amp; Destination</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Delivery / Promo</th>
                <th className="py-3 px-3">Total</th>
                <th className="py-3 pl-3 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ord) => (
                <tr
                  key={ord.id}
                  className="border-b border-[var(--adm-border-subtle)] hover:bg-[var(--adm-hover)] align-top"
                >
                  <td className="py-3.5 pl-5 pr-3 font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)] whitespace-nowrap">
                    #{ord.orderNumber}
                    <div className="text-[10px] font-normal text-[var(--adm-subtle)] mt-0.5">
                      {new Date(ord.createdAt).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-semibold text-[var(--adm-ink)]">{ord.customerName}</div>
                    <div className="text-xs text-[var(--adm-subtle)] max-w-[280px]">
                      {ord.customerAddress}
                    </div>
                  </td>
                  <td className="py-3.5 px-3">
                    {ord.items.map((it) => (
                      <div key={it.id} className="text-xs text-[var(--adm-muted)]">
                        #{it.productNum} {it.productModel} · US {it.sizeUs} ×{it.qty}
                      </div>
                    ))}
                  </td>
                  <td className="py-3.5 px-3 font-[family-name:var(--mono)] text-[11px]">
                    <div className="uppercase text-[var(--adm-ink)] font-bold">{ord.delivery}</div>
                    {ord.promoCode && (
                      <div className="text-[var(--adm-accent)]">
                        {ord.promoCode} (-${ord.discount})
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)] whitespace-nowrap">
                    ${ord.total}
                    <div className="text-[10px] text-[var(--adm-accent)]">
                      +{ord.earnedPoints} PTS
                    </div>
                  </td>
                  <td className="py-3.5 pl-3 pr-5 text-right">
                    <select
                      value={ord.status}
                      onChange={(e) => onUpdateStatus(ord.id, e.target.value as OrderStatus)}
                      className={`py-1.5 px-3 rounded-full border font-[family-name:var(--mono)] text-[10.5px] font-bold cursor-pointer outline-none bg-[var(--adm-card)] ${STATUS_STYLE[ord.status]}`}
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          className="bg-[var(--adm-card)] text-[var(--adm-ink)]"
                        >
                          {st.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});

/* ── PROMOS TAB ────────────────────────────────────────────────────── */
export const AdminPromosTab = memo(function AdminPromosTab({
  promos,
  onCreatePromo,
  onTogglePromo,
  onDeletePromo,
}: {
  promos: readonly PromoRecord[];
  onCreatePromo: (payload: {
    code: string;
    description: string;
    discountType: 'PERCENT' | 'FIXED';
    discountValue: number;
    minSubtotal: number;
    maxUses: number | null;
  }) => Promise<void>;
  onTogglePromo: (pr: PromoRecord) => void;
  onDeletePromo: (pr: PromoRecord) => void;
}) {
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
    discountValue: 15,
    minSubtotal: 0,
    maxUses: 200,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreatePromo({
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      minSubtotal: Number(form.minSubtotal) || 0,
      maxUses: Number(form.maxUses) || null,
    });
    setForm({
      code: '',
      description: '',
      discountType: 'PERCENT',
      discountValue: 15,
      minSubtotal: 0,
      maxUses: 200,
    });
  };

  return (
    <div className="w-full h-full grid grid-cols-[minmax(0,1fr)_360px] gap-5 min-h-0 max-[1024px]:grid-cols-1 max-[1024px]:h-auto">
      <div className={`${ADMIN_UI.card} p-0 flex flex-col min-h-0 overflow-hidden`}>
        <div className="px-5 py-4 border-b border-[var(--adm-border)] shrink-0">
          <h2 className="m-0 text-sm font-bold text-[var(--adm-ink)]">Active &amp; Archived Promos</h2>
        </div>
        <div className={`flex-1 min-h-0 overflow-y-auto overflow-x-auto ${ADMIN_UI.scrollList}`}>
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="sticky top-0 z-10 bg-[var(--adm-card)]">
              <tr className="border-b border-[var(--adm-border)] text-[11px] font-semibold text-[var(--adm-subtle)]">
                <th className="py-2.5 pl-5 pr-3">Code</th>
                <th className="py-2.5 px-3">Discount</th>
                <th className="py-2.5 px-3">Uses</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {promos.map((pr) => (
                <tr key={pr.id} className="border-b border-[var(--adm-border-subtle)]">
                  <td className="py-3 pl-5 pr-3">
                    <div className="font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)]">
                      {pr.code}
                    </div>
                    <div className="text-xs text-[var(--adm-subtle)]">{pr.description}</div>
                  </td>
                  <td className="py-3 px-3 font-[family-name:var(--mono)] font-bold text-[var(--adm-accent)]">
                    {pr.discountType === 'PERCENT'
                      ? `${pr.discountValue}% OFF`
                      : `$${pr.discountValue} OFF`}
                  </td>
                  <td className="py-3 px-3 font-[family-name:var(--mono)] text-[var(--adm-muted)]">
                    {pr.usageCount}
                    {pr.maxUses ? ` / ${pr.maxUses}` : ''}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`font-[family-name:var(--mono)] text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        pr.active
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : 'bg-zinc-500/15 text-[var(--adm-muted)] border-zinc-500/30'
                      }`}
                    >
                      {pr.active ? 'ACTIVE' : 'PAUSED'}
                    </span>
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onTogglePromo(pr)}
                      className={`${ADMIN_UI.btnGhost} mr-2`}
                    >
                      {pr.active ? 'Pause' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePromo(pr)}
                      className="border border-red-500/30 rounded-xl bg-red-500/10 text-red-500 text-xs font-semibold py-1.5 px-2.5 cursor-pointer"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={`${ADMIN_UI.card} h-fit flex flex-col gap-3`}>
        <h2 className="m-0 text-sm font-bold text-[var(--adm-ink)]">Create Promo Code</h2>
        <div>
          <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
            Code
          </label>
          <input
            required
            placeholder="SUMMER25"
            value={form.code}
            onChange={(e) => setForm((f) => ({...f, code: e.target.value.toUpperCase()}))}
            className={ADMIN_UI.input}
          />
        </div>
        <div>
          <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
            Description
          </label>
          <input
            placeholder="25% off drop"
            value={form.description}
            onChange={(e) => setForm((f) => ({...f, description: e.target.value}))}
            className={ADMIN_UI.input}
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
              Type
            </label>
            <select
              value={form.discountType}
              onChange={(e) =>
                setForm((f) => ({...f, discountType: e.target.value as 'PERCENT' | 'FIXED'}))
              }
              className={ADMIN_UI.input}
            >
              <option value="PERCENT" className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                Percent (%)
              </option>
              <option value="FIXED" className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                Fixed ($)
              </option>
            </select>
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
              Value
            </label>
            <input
              type="number"
              min={1}
              required
              value={form.discountValue}
              onChange={(e) => setForm((f) => ({...f, discountValue: Number(e.target.value)}))}
              className={ADMIN_UI.input}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
              Min Subtotal ($)
            </label>
            <input
              type="number"
              min={0}
              value={form.minSubtotal}
              onChange={(e) => setForm((f) => ({...f, minSubtotal: Number(e.target.value)}))}
              className={ADMIN_UI.input}
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
              Max Uses
            </label>
            <input
              type="number"
              min={1}
              value={form.maxUses}
              onChange={(e) => setForm((f) => ({...f, maxUses: Number(e.target.value)}))}
              className={ADMIN_UI.input}
            />
          </div>
        </div>
        <button type="submit" className={`${ADMIN_UI.btnPrimary} py-2.5 mt-1`}>
          + Add Promo Code
        </button>
      </form>
    </div>
  );
});

/* ── THEMES TAB ────────────────────────────────────────────────────── */
export const AdminThemesTab = memo(function AdminThemesTab({
  themes,
  activeThemeName,
  onCreate,
  onEdit,
  onApply,
  onResetDefault,
  onDelete,
}: {
  themes: readonly ThemeRecord[];
  activeThemeName: string | null;
  onCreate: () => void;
  onEdit: (t: ThemeRecord) => void;
  onApply: (name: string) => void;
  onResetDefault: () => void;
  onDelete: (name: string) => void;
}) {
  return (
    <div className="w-full h-full flex flex-col gap-4 min-h-0">
      <div className="flex justify-between items-center gap-3 flex-wrap shrink-0">
        <p className="m-0 text-xs text-[var(--adm-muted)]">
          Click <strong className="text-[var(--adm-ink)]">Apply</strong> on any theme to theme the
          entire Admin Studio ({activeThemeName ? `Active: ${activeThemeName}` : 'Default Obsidian'})
        </p>
        <div className="flex items-center gap-2">
          {activeThemeName && (
            <button type="button" onClick={onResetDefault} className={ADMIN_UI.btnGhost}>
              Reset to Default Dark
            </button>
          )}
          <button type="button" onClick={onCreate} className={ADMIN_UI.btnPrimary}>
            <Plus className="w-4 h-4" />
            <span>New Theme</span>
          </button>
        </div>
      </div>

      <div className={`flex-1 min-h-0 overflow-y-auto pr-1 ${ADMIN_UI.scrollList}`}>
        <div className="grid grid-cols-3 xl:grid-cols-4 gap-4 max-[960px]:grid-cols-1">
          {themes.map((t) => {
            const isAct = activeThemeName === t.name;
            return (
              <div
                key={t.name}
                className={`${ADMIN_UI.card} transition-all ${
                  isAct ? 'border-[var(--adm-accent)] ring-1 ring-[var(--adm-accent)]/50' : ''
                }`}
              >
                <div
                  onClick={() => onApply(t.name)}
                  className="h-16 rounded-xl mb-3 border border-black/10 flex items-end justify-between p-2.5 cursor-pointer"
                  style={{background: `linear-gradient(135deg, ${t.bgA}, ${t.bgB})`}}
                >
                  <span
                    className="font-[family-name:var(--mono)] text-[11px] font-extrabold px-2.5 py-0.5 rounded-full"
                    style={{backgroundColor: t.esp, color: t.gold}}
                  >
                    {t.name.toUpperCase()}
                  </span>
                  <span
                    className="font-[family-name:var(--mono)] text-[10px] font-bold"
                    style={{color: t.ink}}
                  >
                    {t._count?.products ?? 0} shoes
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mb-3">
                  {[t.bgA, t.bgB, t.bgDeep, t.esp, t.gold, t.burnt, t.tip].map((hex, i) => (
                    <span
                      key={`${t.name}-${i}`}
                      title={hex}
                      className="w-5 h-5 rounded-full border border-black/20"
                      style={{backgroundColor: hex}}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onApply(t.name)}
                    className={isAct ? ADMIN_UI.btnPrimary : ADMIN_UI.btnGhost}
                  >
                    {isAct ? 'Active ✓' : 'Apply'}
                  </button>
                  <button type="button" onClick={() => onEdit(t)} className={ADMIN_UI.btnGhost}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(t.name)}
                    className="ml-auto border border-red-500/30 rounded-xl bg-red-500/10 text-red-500 text-xs font-semibold py-1.5 px-2.5 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

/* ── HERO LAYOUT TAB ───────────────────────────────────────────────── */
export const AdminLayoutTab = memo(function AdminLayoutTab({
  heroLayout,
  savingLayout,
  onSelectLayout,
  onOpenStorefront,
}: {
  heroLayout: HeroLayout;
  savingLayout: HeroLayout | null;
  onSelectLayout: (layout: HeroLayout) => void;
  onOpenStorefront: () => void;
}) {
  return (
    <div className="w-full h-full flex flex-col gap-5 min-h-0">
      <div className="flex items-center justify-between flex-wrap gap-3 shrink-0">
        <div>
          <h2 className="m-0 text-base font-bold text-[var(--adm-ink)]">Hero &amp; Navbar Presets</h2>
          <p className="m-0 text-xs text-[var(--adm-muted)] mt-0.5">
            Saved in PostgreSQL — switches the live storefront appearance instantly
          </p>
        </div>
        <button type="button" onClick={onOpenStorefront} className={ADMIN_UI.btnGhost}>
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open Live Store</span>
        </button>
      </div>

      <div className={`flex-1 min-h-0 overflow-y-auto ${ADMIN_UI.scrollList}`}>
        <div className="grid grid-cols-3 gap-5 max-[980px]:grid-cols-1">
          {HERO_LAYOUT_CARDS.map((card) => {
            const isAct = heroLayout === card.id;
            const isSaving = savingLayout === card.id;
            return (
              <div
                key={card.id}
                className={`${ADMIN_UI.card} flex flex-col justify-between gap-4 transition-all ${
                  isAct ? 'border-[var(--adm-accent)] ring-1 ring-[var(--adm-accent)]/40' : ''
                }`}
              >
                <div>
                  <div className="h-40 rounded-xl mb-4 p-3 border border-[var(--adm-border)] bg-[linear-gradient(135deg,#EC8961,#FBCDAA)] relative overflow-hidden flex flex-col justify-between">
                    {card.id === 'spatial' ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="h-3.5 w-14 rounded-full bg-white/65" />
                        <span className="h-4 w-24 rounded-full bg-white/65 flex items-center p-0.5">
                          <span className="h-full w-8 rounded-full bg-[#3A1D0E]" />
                        </span>
                        <span className="h-3.5 w-12 rounded-full bg-white/65" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        {card.id === 'editorial' ? (
                          <span className="w-5 h-5 rounded-md bg-white/55" />
                        ) : (
                          <span className="w-5" />
                        )}
                        <span className="h-4 w-32 rounded-full bg-white/70 flex items-center justify-center gap-1 px-1.5">
                          <span className="h-2 w-7 rounded-full bg-[#3A1D0E]" />
                          <span className="h-2 w-7 rounded-full bg-black/20" />
                        </span>
                        {card.id === 'editorial' ? (
                          <span className="w-8 h-9 rounded-md bg-white/50" />
                        ) : (
                          <span className="w-5" />
                        )}
                      </div>
                    )}

                    <div className="flex flex-col items-center gap-1">
                      <span className="h-4 w-28 rounded bg-white/70" />
                      <div className="flex gap-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-white/75" />
                        <span className="w-2.5 h-2.5 rounded-full bg-[#3A1D0E]" />
                        <span className="w-2.5 h-2.5 rounded-full bg-white/75" />
                      </div>
                    </div>

                    {card.id === 'minimal' ? (
                      <div className="-mx-3 -mb-3 px-3 py-1.5 bg-white/60 flex items-center justify-between">
                        <span className="h-2.5 w-12 rounded-full bg-black/20" />
                        <span className="h-3 w-14 rounded-full bg-[#3A1D0E]" />
                      </div>
                    ) : card.id === 'spatial' ? (
                      <div className="flex items-center justify-between">
                        <span className="h-3 w-14 rounded-full bg-white/65" />
                        <span className="h-3 w-16 rounded-full bg-white/65" />
                        <span className="h-3 w-14 rounded-full bg-[#3A1D0E]" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="h-2.5 w-12 rounded-full bg-white/65" />
                        <span className="h-3 w-20 rounded-full bg-[#3A1D0E]/80" />
                        <span className="h-2.5 w-12 rounded-full bg-white/65" />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h3 className="m-0 text-sm font-bold text-[var(--adm-ink)]">{card.title}</h3>
                    <span
                      className={`font-[family-name:var(--mono)] text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${
                        isAct
                          ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-ink)]'
                          : 'bg-[var(--adm-surface-alt)] text-[var(--adm-muted)]'
                      }`}
                    >
                      {isAct ? 'ACTIVE' : card.tag}
                    </span>
                  </div>
                  <p className="m-0 text-xs leading-relaxed text-[var(--adm-muted)]">{card.desc}</p>
                </div>

                <button
                  type="button"
                  disabled={isAct || isSaving}
                  onClick={() => onSelectLayout(card.id)}
                  className={`${isAct ? ADMIN_UI.btnGhost : ADMIN_UI.btnPrimary} w-full py-2.5`}
                >
                  {isAct ? 'Currently Active ✓' : isSaving ? 'Saving...' : 'Activate Layout'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

/* ── CREATE SILHOUETTE DRAWER ──────────────────────────────────────── */
export interface CreateFormState {
  num: string;
  model: string;
  themeName: string;
  cat: FootwearCategory;
  gender: ProductGender;
  price: number;
  isNew: boolean;
  active: boolean;
  url: string;
  isLocal: boolean;
  modelGlb: string;
  desc: string;
}

export function CreateSilhouetteDrawer({
  form,
  themes,
  generating3D,
  onChange,
  onUploadAsset,
  onGenerate3D,
  onClose,
  onSubmit,
}: {
  form: CreateFormState;
  themes: readonly ThemeRecord[];
  generating3D: {progress: number; status: string} | null;
  onChange: (patch: Partial<CreateFormState>) => void;
  onUploadAsset: (file: File, kind: 'image' | 'model') => void;
  onGenerate3D: () => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="fixed inset-0 z-110 bg-black/60 backdrop-blur-xs flex justify-end">
      <form
        onSubmit={onSubmit}
        className="w-[min(460px,100vw)] h-full bg-[var(--adm-card)] border-l border-[var(--adm-border)] flex flex-col overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[var(--adm-border)] flex items-center justify-between shrink-0">
          <h2 className="m-0 text-lg font-black text-[var(--adm-ink)]">New Silhouette</h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg border-0 bg-[var(--adm-surface-alt)] text-[var(--adm-muted)] grid place-items-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className={`flex-1 min-h-0 overflow-y-auto p-6 ${ADMIN_UI.scrollList}`}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                SKU #
              </label>
              <input
                required
                value={form.num}
                onChange={(e) => onChange({num: e.target.value})}
                className={ADMIN_UI.input}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Price ($)
              </label>
              <input
                type="number"
                required
                min={1}
                value={form.price}
                onChange={(e) => onChange({price: Number(e.target.value)})}
                className={ADMIN_UI.input}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Model Name
              </label>
              <input
                required
                placeholder="e.g. Stratus Knit"
                value={form.model}
                onChange={(e) => onChange({model: e.target.value})}
                className={ADMIN_UI.input}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Theme
              </label>
              <select
                value={form.themeName}
                onChange={(e) => onChange({themeName: e.target.value})}
                className={ADMIN_UI.input}
              >
                {themes.map((t) => (
                  <option key={t.name} value={t.name} className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Category
              </label>
              <select
                value={form.cat}
                onChange={(e) => onChange({cat: e.target.value as FootwearCategory})}
                className={ADMIN_UI.input}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Gender
              </label>
              <select
                value={form.gender}
                onChange={(e) => onChange({gender: e.target.value as ProductGender})}
                className={ADMIN_UI.input}
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g} className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Image URL or Upload
              </label>
              <div className="flex gap-2">
                <input
                  required
                  value={form.url}
                  onChange={(e) => onChange({url: e.target.value})}
                  className={ADMIN_UI.input}
                />
                <label className={`${ADMIN_UI.btnGhost} shrink-0`}>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Img</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.avif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadAsset(f, 'image');
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                3D Model (.GLB optional)
              </label>
              <div className="flex gap-2">
                <input
                  placeholder="/uploads/models/shoe.glb"
                  value={form.modelGlb}
                  onChange={(e) => onChange({modelGlb: e.target.value})}
                  className={ADMIN_UI.input}
                />
                <label className={`${ADMIN_UI.btnGhost} shrink-0`}>
                  <Upload className="w-3.5 h-3.5" />
                  <span>GLB</span>
                  <input
                    type="file"
                    accept=".glb,.gltf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadAsset(f, 'model');
                    }}
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={Boolean(generating3D) || !form.url.trim()}
                onClick={onGenerate3D}
                className="mt-2 relative overflow-hidden w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--adm-accent)]/40 bg-[var(--adm-accent)]/12 text-[var(--adm-accent)] hover:bg-[var(--adm-accent)]/20 text-xs font-bold py-2 px-3 cursor-pointer transition-colors disabled:opacity-50"
              >
                {generating3D && (
                  <span
                    className="absolute inset-y-0 left-0 bg-[var(--adm-accent)]/22 transition-[width] duration-500"
                    style={{width: `${Math.max(8, generating3D.progress)}%`}}
                  />
                )}
                <Sparkles className={`relative z-10 w-3.5 h-3.5 ${generating3D ? 'animate-pulse' : ''}`} />
                <span className="relative z-10">
                  {generating3D
                    ? `${generating3D.status} (${generating3D.progress}%)`
                    : 'Generate 3D (.glb) from Image — Free AI'}
                </span>
              </button>
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--adm-muted)] mb-1">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={form.desc}
                onChange={(e) => onChange({desc: e.target.value})}
                className={ADMIN_UI.input}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-2.5 p-5 border-t border-[var(--adm-border)] shrink-0">
          <button type="button" onClick={onClose} className={`${ADMIN_UI.btnGhost} flex-1 py-2.5`}>
            Cancel
          </button>
          <button type="submit" className={`${ADMIN_UI.btnPrimary} flex-1 py-2.5`}>
            Create Silhouette
          </button>
        </div>
      </form>
    </div>
  );
}

/* ── THEME EDITOR MODAL ────────────────────────────────────────────── */
export function ThemeEditorModal({
  editingThemeName,
  form,
  onChange,
  onClose,
  onSubmit,
}: {
  editingThemeName: string | null;
  form: typeof DEFAULT_THEME_FORM;
  onChange: (patch: Partial<typeof DEFAULT_THEME_FORM>) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="fixed inset-0 z-110 bg-black/65 backdrop-blur-xs grid place-items-center p-4 overflow-y-auto">
      <form
        onSubmit={onSubmit}
        className="w-[min(640px,100%)] rounded-2xl bg-[var(--adm-card)] border border-[var(--adm-border)] p-6 shadow-2xl my-8"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="m-0 text-lg font-black text-[var(--adm-ink)]">
            {editingThemeName ? `Edit Theme: ${editingThemeName}` : 'New Color Theme'}
          </h2>
          <button type="button" onClick={onClose} className={ADMIN_UI.btnGhost}>
            Close
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div>
            <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
              Theme Name
            </label>
            <input
              required
              disabled={Boolean(editingThemeName)}
              value={form.name}
              onChange={(e) => onChange({name: e.target.value})}
              className={ADMIN_UI.input}
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--adm-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.dark}
                onChange={(e) => onChange({dark: e.target.checked})}
              />
              Dark Theme Mode
            </label>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5 max-[600px]:grid-cols-2">
          {(
            [
              'bgA', 'bgB', 'bgDeep', 'glow', 'ink', 'sub', 'esp', 'gold', 'burnt',
              'tip', 'pale', 'sh', 'disc', 'keyInk', 'hexS',
            ] as const
          ).map((token) => (
            <div key={token} className="flex items-center gap-2">
              <input
                type="color"
                value={form[token]}
                onChange={(e) => onChange({[token]: e.target.value})}
                className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="font-[family-name:var(--mono)] text-[10px] text-[var(--adm-subtle)]">
                  {token}
                </div>
                <input
                  value={form[token]}
                  onChange={(e) => onChange({[token]: e.target.value})}
                  className="w-full text-xs font-[family-name:var(--mono)] bg-transparent border-b border-[var(--adm-border)] text-[var(--adm-ink)] outline-none"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2.5 mt-5 pt-4 border-t border-[var(--adm-border)]">
          <button type="button" onClick={onClose} className={ADMIN_UI.btnGhost}>
            Cancel
          </button>
          <button type="submit" className={ADMIN_UI.btnPrimary}>
            Save Theme
          </button>
        </div>
      </form>
    </div>
  );
}
