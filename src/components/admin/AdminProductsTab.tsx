import {Check, Search, Sparkles, Trash2, Upload} from 'lucide-react';
import {memo, useEffect, useMemo, useRef, useState} from 'react';
import type {ThemeRecord} from '../../api/client';
import {resolveAssetUrl, type FootwearCategory, type Product, type ProductGender, type ShoeSize} from '../../data/shoes';
import {FitImage} from '../FitImage';
import {Shoe3DViewer} from '../Shoe3DViewer';
import {ADMIN_UI, CATEGORIES} from './shared';

export interface InspectorFormState {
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
  w: number;
  h: number;
  modelGlb: string;
  desc: string;
  rating: string;
}

interface AdminProductsTabProps {
  products: readonly Product[];
  themes: readonly ThemeRecord[];
  sizes: readonly ShoeSize[];
  selectedProduct: Product | null;
  inspectorForm: InspectorFormState;
  inspectorStock: Record<string, number>;
  savingInspector: boolean;
  uploadingImage: boolean;
  uploadingModel: boolean;
  generating3D: {progress: number; status: string} | null;
  onSelectProduct: (p: Product) => void;
  onChangeInspectorForm: (patch: Partial<InspectorFormState>) => void;
  onChangeInspectorStock: (us: string, stock: number) => void;
  onUploadAsset: (file: File, kind: 'image' | 'model') => void;
  onGenerate3D: () => void;
  onSaveInspector: () => void;
  onDeleteProduct: (p: Product) => void;
}

export const AdminProductsTab = memo(function AdminProductsTab({
  products,
  themes,
  sizes,
  selectedProduct,
  inspectorForm,
  inspectorStock,
  savingInspector,
  uploadingImage,
  uploadingModel,
  generating3D,
  onSelectProduct,
  onChangeInspectorForm,
  onChangeInspectorStock,
  onUploadAsset,
  onGenerate3D,
  onSaveInspector,
  onDeleteProduct,
}: AdminProductsTabProps) {
  const [prodQuery, setProdQuery] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState<'ALL' | FootwearCategory>('ALL');
  const [previewMode, setPreviewMode] = useState<'2d' | '3d'>('2d');
  const isDragging3DRef = useRef(false);
  const dragStart3DRef = useRef({x: 0, y: 0, yaw: 0, pitch: 0});
  const dragDelta3DRef = useRef({yaw: 0, pitch: 0});

  const resolvedGlb = inspectorForm.modelGlb ? resolveAssetUrl(inspectorForm.modelGlb) : '';

  useEffect(() => {
    dragDelta3DRef.current = {yaw: 0, pitch: 0};
    isDragging3DRef.current = false;
    if (!resolvedGlb) setPreviewMode('2d');
  }, [selectedProduct?.num, resolvedGlb]);

  const themeMap = useMemo(() => new Map(themes.map((t) => [t.name, t])), [themes]);

  const filteredProducts = useMemo(() => {
    const q = prodQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (prodCatFilter !== 'ALL' && p.cat !== prodCatFilter) return false;
      if (q && !`${p.num} ${p.model} ${p.name} ${p.cat} ${p.gender}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, prodCatFilter, prodQuery]);

  return (
    <div className="w-full h-full grid grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_430px] gap-5 min-h-0 max-[1120px]:grid-cols-1 max-[1120px]:h-auto">
      {/* Left: Master Catalog Table */}
      <div className={`${ADMIN_UI.card} p-0 flex flex-col min-h-0 overflow-hidden`}>
        <div className="p-4 border-b border-[var(--adm-border)] flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[var(--adm-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search SKU, model, theme..."
              value={prodQuery}
              onChange={(e) => setProdQuery(e.target.value)}
              className={`${ADMIN_UI.input} pl-8`}
            />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['ALL', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setProdCatFilter(cat)}
                className={`border rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                  prodCatFilter === cat
                    ? 'bg-[var(--adm-accent)] text-[var(--adm-accent-ink)] border-[var(--adm-accent)]'
                    : 'bg-transparent text-[var(--adm-muted)] border-[var(--adm-border)] hover:text-[var(--adm-ink)]'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex-1 min-h-0 overflow-y-auto overflow-x-auto ${ADMIN_UI.scrollList}`}>
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="sticky top-0 z-10 bg-[var(--adm-card)]">
              <tr className="border-b border-[var(--adm-border)] text-[11px] font-semibold text-[var(--adm-subtle)]">
                <th className="py-2.5 pl-4 pr-2">SKU</th>
                <th className="py-2.5 px-2">Product</th>
                <th className="py-2.5 px-2">Theme</th>
                <th className="py-2.5 px-2">Price</th>
                <th className="py-2.5 px-2">Stock</th>
                <th className="py-2.5 pl-2 pr-4 text-right">Asset</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const isSel = selectedProduct?.num === p.num;
                const th = themeMap.get(p.name);
                const stockPct = Math.min(100, Math.round(((p.totalStock ?? 0) / 120) * 100));
                return (
                  <tr
                    key={p.num}
                    onClick={() => onSelectProduct(p)}
                    style={
                      isSel
                        ? {
                            backgroundColor: 'var(--adm-accent-soft)',
                            boxShadow: 'inset 3px 0 0 var(--adm-accent)',
                          }
                        : undefined
                    }
                    className={`border-b border-[var(--adm-border-subtle)] cursor-pointer transition-colors ${
                      isSel ? '' : 'hover:bg-[var(--adm-hover)]'
                    }`}
                  >
                    <td className="py-3 pl-4 pr-2 font-[family-name:var(--mono)] text-xs font-bold text-[var(--adm-muted)]">
                      #{p.num}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 border border-black/5">
                          <div className="w-full">
                            <FitImage product={p} width={p.w === 3504 ? 1200 : 320} />
                          </div>
                        </div>
                        <div>
                          <div className="font-bold text-[var(--adm-ink)] flex items-center gap-1.5">
                            <span>{p.model}</span>
                            {p.isNew && (
                              <span className="font-[family-name:var(--mono)] text-[9px] px-1.5 py-0.5 rounded bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]">
                                NEW
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--adm-subtle)]">
                            {p.cat} · {p.gender}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[var(--adm-muted)]">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/20"
                          style={{backgroundColor: th?.bgA ?? '#888'}}
                        />
                        {p.name}
                      </span>
                    </td>
                    <td className="py-3 px-2 font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)]">
                      ${p.price}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 rounded-full bg-[var(--adm-border)] overflow-hidden">
                          <div
                            style={{width: `${stockPct}%`}}
                            className={`h-full rounded-full ${
                              stockPct < 35 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                        </div>
                        <span className="font-[family-name:var(--mono)] text-[11px] text-[var(--adm-muted)]">
                          {p.totalStock ?? 0}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                      {p.modelGlb ? (
                        <span className="inline-block whitespace-nowrap font-[family-name:var(--mono)] text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--adm-surface-alt)] text-emerald-500 border border-[var(--adm-border)]">
                          3D GLB ✓
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--adm-subtle)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Contextual Product Inspector */}
      {selectedProduct && (
        <div className={`${ADMIN_UI.card} p-0 flex flex-col min-h-0 overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[var(--adm-border)] flex items-start justify-between gap-2 shrink-0">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-base font-black text-[var(--adm-ink)]">
                  #{selectedProduct.num} {inspectorForm.model}
                </h2>
                <span
                  className={`font-[family-name:var(--mono)] text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    inspectorForm.active
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-zinc-500/20 text-[var(--adm-muted)]'
                  }`}
                >
                  {inspectorForm.active ? 'Active' : 'Archived'}
                </span>
              </div>
              <div className="text-[11px] text-[var(--adm-subtle)] mt-0.5">
                Live inspector · edits sync to PostgreSQL
              </div>
            </div>
            <button
              type="button"
              title="Delete or archive product"
              onClick={() => onDeleteProduct(selectedProduct)}
              className="w-8 h-8 rounded-lg border border-red-500/30 bg-red-500/10 text-red-500 grid place-items-center cursor-pointer hover:bg-red-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className={`flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-4 ${ADMIN_UI.scrollList}`}>
            <div
              onPointerDown={(e) => {
                if (previewMode !== '3d' || e.button !== 0) return;
                e.preventDefault();
                isDragging3DRef.current = true;
                dragStart3DRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  yaw: dragDelta3DRef.current.yaw,
                  pitch: dragDelta3DRef.current.pitch,
                };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onPointerMove={(e) => {
                if (!isDragging3DRef.current) return;
                const dx = e.clientX - dragStart3DRef.current.x;
                const dy = e.clientY - dragStart3DRef.current.y;
                dragDelta3DRef.current = {
                  yaw: dragStart3DRef.current.yaw + (dx / 130) * Math.PI,
                  pitch: Math.max(-0.85, Math.min(0.85, dragStart3DRef.current.pitch + (dy / 160) * 1.0)),
                };
              }}
              onPointerUp={(e) => {
                if (!isDragging3DRef.current) return;
                isDragging3DRef.current = false;
                dragDelta3DRef.current = {yaw: 0, pitch: 0};
                try {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                } catch {
                  // ignore
                }
              }}
              onPointerCancel={() => {
                isDragging3DRef.current = false;
                dragDelta3DRef.current = {yaw: 0, pitch: 0};
              }}
              className={`relative h-48 rounded-xl overflow-hidden grid place-items-center p-4 border border-[var(--adm-border)] shrink-0 select-none ${
                previewMode === '3d' ? 'cursor-grab active:cursor-grabbing touch-none' : ''
              }`}
              style={{
                background: `linear-gradient(135deg, ${themeMap.get(inspectorForm.themeName)?.bgA ?? '#EC8961'}, ${themeMap.get(inspectorForm.themeName)?.bgB ?? '#FBCDAA'})`,
              }}
            >
              {resolvedGlb && (
                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute left-3 top-3 z-20 inline-flex items-center p-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewMode('2d')}
                    className={`border-0 rounded-full px-2.5 py-0.5 font-[family-name:var(--mono)] text-[9.5px] font-extrabold cursor-pointer transition-colors ${
                      previewMode === '2d' ? 'bg-white text-black' : 'bg-transparent text-white/75 hover:text-white'
                    }`}
                  >
                    2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('3d')}
                    className={`border-0 rounded-full px-2.5 py-0.5 font-[family-name:var(--mono)] text-[9.5px] font-extrabold cursor-pointer transition-colors ${
                      previewMode === '3d' ? 'bg-[#F6A35C] text-black' : 'bg-transparent text-white/75 hover:text-white'
                    }`}
                  >
                    3D · GLB
                  </button>
                </div>
              )}

              {previewMode === '3d' && resolvedGlb ? (
                <>
                  <div className="absolute inset-0">
                    <Shoe3DViewer
                      modelUrl={resolvedGlb}
                      baseRotY={selectedProduct.modelRotY ?? 0}
                      angle={0}
                      hoverX={0}
                      hoverY={0}
                      isDraggingRef={isDragging3DRef}
                      dragDeltaRef={dragDelta3DRef}
                      zoomScale={0.92}
                      rimColor={themeMap.get(inspectorForm.themeName)?.gold}
                      underColor={themeMap.get(inspectorForm.themeName)?.bgA}
                    />
                  </div>
                  <span className="absolute right-3 bottom-2.5 z-10 pointer-events-none font-[family-name:var(--mono)] text-[9px] font-bold px-2 py-0.5 rounded-full bg-black/45 text-white/85 backdrop-blur-xs">
                    DRAG TO ROTATE 360°
                  </span>
                </>
              ) : (
                <div className="w-[70%] max-w-[205px]">
                  <FitImage
                    product={{
                      ...selectedProduct,
                      url: inspectorForm.url,
                      isLocal: inspectorForm.isLocal,
                    }}
                    width={selectedProduct.w === 3504 ? 1400 : 600}
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
                  Model Name
                </label>
                <input
                  value={inspectorForm.model}
                  onChange={(e) => onChangeInspectorForm({model: e.target.value})}
                  className={ADMIN_UI.input}
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
                  Base Price ($)
                </label>
                <input
                  type="number"
                  min={1}
                  value={inspectorForm.price}
                  onChange={(e) => onChangeInspectorForm({price: Number(e.target.value)})}
                  className={ADMIN_UI.input}
                />
              </div>
              <div>
                <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
                  Theme
                </label>
                <select
                  value={inspectorForm.themeName}
                  onChange={(e) => onChangeInspectorForm({themeName: e.target.value})}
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
                <label className="block text-[10.5px] font-semibold text-[var(--adm-muted)] mb-1">
                  Category
                </label>
                <select
                  value={inspectorForm.cat}
                  onChange={(e) =>
                    onChangeInspectorForm({cat: e.target.value as FootwearCategory})
                  }
                  className={ADMIN_UI.input}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-[var(--adm-card)] text-[var(--adm-ink)]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end gap-3 pb-1">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--adm-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inspectorForm.active}
                    onChange={(e) => onChangeInspectorForm({active: e.target.checked})}
                  />
                  Published
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--adm-ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inspectorForm.isNew}
                    onChange={(e) => onChangeInspectorForm({isNew: e.target.checked})}
                  />
                  New
                </label>
              </div>
            </div>

            <div>
              <div className="text-[10.5px] font-semibold text-[var(--adm-muted)] mb-2">
                US Size Inventory
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {sizes.map((sz) => (
                  <div
                    key={sz.us}
                    className="flex items-center justify-between px-2 py-1 rounded-lg bg-[var(--adm-input)] border border-[var(--adm-border)]"
                  >
                    <span className="font-[family-name:var(--mono)] text-[10px] text-[var(--adm-muted)]">
                      {sz.us}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={inspectorStock[sz.us] ?? 0}
                      onChange={(e) => onChangeInspectorStock(sz.us, Number(e.target.value))}
                      className="w-9 text-right bg-transparent border-0 text-[var(--adm-ink)] font-[family-name:var(--mono)] text-xs font-bold outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-[var(--adm-border)] bg-[var(--adm-surface-alt)] flex flex-col gap-2.5 shrink-0">
            <div className="grid grid-cols-2 gap-2">
              <label className={`${ADMIN_UI.btnGhost} w-full`}>
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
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
              <label className={`${ADMIN_UI.btnGhost} w-full`}>
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingModel ? 'Uploading...' : 'Upload .GLB'}</span>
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
              disabled={Boolean(generating3D) || !inspectorForm.url.trim()}
              onClick={onGenerate3D}
              className="relative overflow-hidden w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--adm-accent)]/40 bg-[var(--adm-accent)]/12 text-[var(--adm-accent)] hover:bg-[var(--adm-accent)]/20 text-xs font-bold py-2 px-3 cursor-pointer transition-colors disabled:opacity-50"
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
                  : 'Generate 3D (.glb) — Free AI'}
              </span>
            </button>
            <button
              type="button"
              disabled={savingInspector}
              onClick={onSaveInspector}
              className={`${ADMIN_UI.btnPrimary} w-full py-2.5`}
            >
              <Check className="w-4 h-4" />
              <span>{savingInspector ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
});
