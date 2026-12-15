import {
  Boxes,
  ExternalLink,
  LayoutGrid,
  LayoutTemplate,
  LogOut,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Tag,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  api,
  getAdminToken,
  setAdminToken,
  type AdminProfile,
  type AdminStats,
  type HeroLayout,
  type OrderRecord,
  type OrderStatus,
  type PromoRecord,
  type ThemeRecord,
} from '../api/client';
import type {Product, ShoeSize} from '../data/shoes';
import {AdminCommandPalette} from './admin/AdminCommandPalette';
import {
  AdminInventoryTab,
  AdminLayoutTab,
  AdminOrdersTab,
  AdminPromosTab,
  AdminThemesTab,
  CreateSilhouetteDrawer,
  ThemeEditorModal,
  type CreateFormState,
} from './admin/AdminOtherTabs';
import {AdminOverviewTab} from './admin/AdminOverviewTab';
import {AdminProductsTab, type InspectorFormState} from './admin/AdminProductsTab';
import {
  ADMIN_UI,
  AeroMonogram,
  buildAdminThemeStyle,
  DEFAULT_THEME_FORM,
  getSavedAdminThemeName,
  saveAdminThemeName,
} from './admin/shared';

type AdminTab = 'overview' | 'products' | 'inventory' | 'orders' | 'promos' | 'themes' | 'layout';

interface AdminDashboardProps {
  active: boolean;
  sizes: readonly ShoeSize[];
  heroLayout: HeroLayout;
  onChangeHeroLayout: (layout: HeroLayout) => void;
  onOpenStorefront: () => void;
  onDataChanged: () => Promise<void> | void;
  onPreviewTheme: (themeName: string) => void;
}

export function AdminDashboard({
  active,
  sizes,
  heroLayout,
  onChangeHeroLayout,
  onOpenStorefront,
  onDataChanged,
  onPreviewTheme,
}: AdminDashboardProps) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState('admin@aeroatelier.com');
  const [password, setPassword] = useState('AeroAdmin2026!');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeAdminThemeName, setActiveAdminThemeName] = useState<string | null>(() =>
    getSavedAdminThemeName(),
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [themes, setThemes] = useState<ThemeRecord[]>([]);
  const [promos, setPromos] = useState<PromoRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  // Product Inspector state
  const [selectedProdNum, setSelectedProdNum] = useState<string>('');
  const [inspectorForm, setInspectorForm] = useState<InspectorFormState>({
    num: '',
    model: '',
    themeName: 'Ember',
    cat: 'Sneakers',
    gender: 'unisex',
    price: 155,
    isNew: false,
    active: true,
    url: '/uploads/images/boot-chelsea.png',
    isLocal: true,
    w: 1024,
    h: 768,
    modelGlb: '',
    desc: '',
    rating: '4.9 ★ · VERIFIED',
  });
  const [inspectorStock, setInspectorStock] = useState<Record<string, number>>({});
  const [savingInspector, setSavingInspector] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingModel, setUploadingModel] = useState(false);
  const [generating3D, setGenerating3D] = useState<{
    target: 'inspector' | 'create';
    progress: number;
    status: string;
  } | null>(null);

  // Create Drawer state
  const [creatingDrawerOpen, setCreatingDrawerOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateFormState>({
    num: '',
    model: '',
    themeName: 'Ember',
    cat: 'Sneakers',
    gender: 'unisex',
    price: 165,
    isNew: true,
    active: true,
    url: '/uploads/images/boot-chelsea.png',
    isLocal: true,
    modelGlb: '',
    desc: '',
  });

  // Inventory tab state
  const [invProdId, setInvProdId] = useState<string>('');
  const [invDraft, setInvDraft] = useState<Record<string, number>>({});
  const [savingInv, setSavingInv] = useState(false);

  // Theme Modal state
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [editingThemeName, setEditingThemeName] = useState<string | null>(null);
  const [themeForm, setThemeForm] = useState(DEFAULT_THEME_FORM);

  // Layout switcher state
  const [savingLayout, setSavingLayout] = useState<HeroLayout | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  const handleApplyAdminTheme = useCallback(
    (name: string | null) => {
      setActiveAdminThemeName(name);
      saveAdminThemeName(name);
      if (name) {
        onPreviewTheme(name);
        notify(`Applied "${name}" theme to Admin Studio`);
      } else {
        notify('Restored default Obsidian theme');
      }
    },
    [notify, onPreviewTheme],
  );

  const populateInspector = useCallback(
    (p: Product) => {
      setSelectedProdNum(p.num);
      setInspectorForm({
        num: p.num,
        model: p.model,
        themeName: p.name,
        cat: p.cat,
        gender: p.gender,
        price: p.price,
        isNew: p.isNew,
        active: p.active ?? true,
        url: p.url,
        isLocal: Boolean(p.isLocal),
        w: p.w,
        h: p.h,
        modelGlb: p.modelGlb || '',
        desc: p.desc,
        rating: p.rating,
      });
      const stockMap: Record<string, number> = {};
      for (const sz of sizes) {
        const found = p.inventory?.find((i) => i.us === sz.us);
        stockMap[sz.us] = found ? found.stock : 0;
      }
      setInspectorStock(stockMap);
    },
    [sizes],
  );

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, p, t, pr, o] = await Promise.all([
        api.getStats(),
        api.getProducts(true),
        api.getThemes(),
        api.getPromos(),
        api.getOrders(),
      ]);
      setStats(s);
      setProducts(p);
      setThemes(t);
      setPromos(pr);
      setOrders(o);

      if (p.length > 0) {
        const currentSelected = p.find((x) => x.num === selectedProdNum) ?? p[5] ?? p[0];
        populateInspector(currentSelected);
        if (!invProdId) {
          const first = p[0];
          setInvProdId(first.id || first.num);
          const map: Record<string, number> = {};
          for (const sz of sizes) {
            const found = first.inventory?.find((i) => i.us === sz.us);
            map[sz.us] = found ? found.stock : 0;
          }
          setInvDraft(map);
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, [invProdId, notify, populateInspector, selectedProdNum, sizes]);

  useEffect(() => {
    if (!active) return;
    const token = getAdminToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .me()
      .then((profile) => {
        setAdmin(profile);
        setAuthChecked(true);
      })
      .catch(() => {
        setAdminToken(null);
        setAdmin(null);
        setAuthChecked(true);
      });
  }, [active]);

  useEffect(() => {
    if (active && admin) loadAllAdminData();
  }, [active, admin, loadAllAdminData]);

  useEffect(() => {
    if (!active || !admin) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, admin]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await api.login(email, password);
      setAdminToken(res.accessToken);
      setAdmin(res.admin);
      notify(`Signed in as ${res.admin.name}`);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setAdmin(null);
    notify('Signed out');
  };

  const handleUploadAsset = useCallback(
    async (file: File, kind: 'image' | 'model', target: 'inspector' | 'create') => {
      if (kind === 'image') setUploadingImage(true);
      else setUploadingModel(true);
      try {
        const res = kind === 'image' ? await api.uploadImage(file) : await api.uploadModel(file);
        if (target === 'inspector') {
          setInspectorForm((f) =>
            kind === 'image' ? {...f, url: res.url, isLocal: true} : {...f, modelGlb: res.url},
          );
        } else {
          setCreateForm((f) =>
            kind === 'image' ? {...f, url: res.url, isLocal: true} : {...f, modelGlb: res.url},
          );
        }
        notify(`Uploaded ${res.originalName}`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Upload failed');
      } finally {
        if (kind === 'image') setUploadingImage(false);
        else setUploadingModel(false);
      }
    },
    [notify],
  );

  const handleGenerate3D = useCallback(
    async (target: 'inspector' | 'create', imageUrl: string, modelName?: string) => {
      if (!imageUrl.trim()) {
        notify('Upload or enter a product image first');
        return;
      }
      setGenerating3D({target, progress: 5, status: 'starting'});
      try {
        const start = await api.startGenerate3D(imageUrl, modelName);
        setGenerating3D({target, progress: Math.max(10, start.progress), status: start.status});
        notify('Free AI 3D generation started — building .glb mesh...');

        for (let attempt = 0; attempt < 90; attempt++) {
          await new Promise((r) => window.setTimeout(r, 2500));
          const poll = await api.pollGenerate3D(start.taskId, modelName);
          setGenerating3D({
            target,
            progress: Math.max(10, poll.progress),
            status: poll.status,
          });

          if (poll.status === 'success' && poll.url) {
            if (target === 'inspector') {
              setInspectorForm((f) => ({...f, modelGlb: poll.url!}));
            } else {
              setCreateForm((f) => ({...f, modelGlb: poll.url!}));
            }
            notify(`3D model generated & saved (${poll.filename ?? 'model.glb'})`);
            return;
          }
          if (poll.status === 'failed') {
            throw new Error(poll.error || '3D generation failed');
          }
        }
        throw new Error('3D generation timed out — please try again.');
      } catch (err) {
        notify(err instanceof Error ? err.message : '3D generation failed');
      } finally {
        setGenerating3D(null);
      }
    },
    [notify],
  );

  const handleSaveInspector = useCallback(async () => {
    const targetProd = products.find((p) => p.num === selectedProdNum);
    if (!targetProd) return;
    setSavingInspector(true);
    try {
      const id = targetProd.id || targetProd.num;
      await api.updateProduct(id, {
        model: inspectorForm.model.trim(),
        themeName: inspectorForm.themeName,
        cat: inspectorForm.cat,
        gender: inspectorForm.gender,
        price: Number(inspectorForm.price),
        isNew: inspectorForm.isNew,
        active: inspectorForm.active,
        url: inspectorForm.url.trim(),
        isLocal: inspectorForm.isLocal,
        modelGlb: inspectorForm.modelGlb.trim() || null,
        desc: inspectorForm.desc.trim(),
      });
      await api.updateInventory(
        id,
        sizes.map((sz) => ({us: sz.us, stock: Math.max(0, Number(inspectorStock[sz.us] ?? 0))})),
      );
      notify(`Saved #${targetProd.num} ${inspectorForm.model}`);
      await loadAllAdminData();
      await onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSavingInspector(false);
    }
  }, [inspectorForm, inspectorStock, loadAllAdminData, notify, onDataChanged, products, selectedProdNum, sizes]);

  const openCreateDrawer = () => {
    const nextNum = String(
      Math.max(16, ...products.map((p) => Number(p.num) || 0)) + 1,
    ).padStart(2, '0');
    setCreateForm({
      num: nextNum,
      model: '',
      themeName: themes[0]?.name || 'Ember',
      cat: 'Sneakers',
      gender: 'unisex',
      price: 165,
      isNew: true,
      active: true,
      url: '/uploads/images/boot-chelsea.png',
      isLocal: true,
      modelGlb: '',
      desc: '',
    });
    setCreatingDrawerOpen(true);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createProduct({
        ...createForm,
        price: Number(createForm.price),
        bbox: [0, 0, 1, 1],
        w: 1024,
        h: 768,
        modelGlb: createForm.modelGlb.trim() || null,
      });
      setCreatingDrawerOpen(false);
      setSelectedProdNum(created.num);
      notify(`Created #${created.num} ${created.model}`);
      await loadAllAdminData();
      await onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Create failed');
    }
  };

  const handleDeleteProduct = useCallback(
    async (p: Product) => {
      try {
        const res = await api.deleteProduct(p.id || p.num);
        notify(res.archived ? `Archived ${p.model} (referenced by orders)` : `Deleted ${p.model}`);
        await loadAllAdminData();
        await onDataChanged();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Delete failed');
      }
    },
    [loadAllAdminData, notify, onDataChanged],
  );

  const selectInventoryProduct = useCallback(
    (idOrNum: string) => {
      setInvProdId(idOrNum);
      const p = products.find((x) => (x.id || x.num) === idOrNum);
      const map: Record<string, number> = {};
      for (const sz of sizes) {
        const found = p?.inventory?.find((i) => i.us === sz.us);
        map[sz.us] = found ? found.stock : 0;
      }
      setInvDraft(map);
    },
    [products, sizes],
  );

  const handleSaveInventory = useCallback(async () => {
    if (!invProdId) return;
    setSavingInv(true);
    try {
      await api.updateInventory(
        invProdId,
        sizes.map((sz) => ({us: sz.us, stock: Math.max(0, Number(invDraft[sz.us] ?? 0))})),
      );
      notify('Inventory updated');
      await loadAllAdminData();
      await onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Inventory update failed');
    } finally {
      setSavingInv(false);
    }
  }, [invDraft, invProdId, loadAllAdminData, notify, onDataChanged, sizes]);

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingThemeName) {
        await api.updateTheme(editingThemeName, themeForm);
        notify(`Updated theme "${themeForm.name}"`);
      } else {
        await api.createTheme(themeForm);
        notify(`Created theme "${themeForm.name}"`);
      }
      setThemeModalOpen(false);
      await loadAllAdminData();
      await onDataChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Theme save failed');
    }
  };

  const handleDeleteTheme = useCallback(
    async (name: string) => {
      try {
        await api.deleteTheme(name);
        notify(`Deleted theme "${name}"`);
        await loadAllAdminData();
        await onDataChanged();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Cannot delete theme');
      }
    },
    [loadAllAdminData, notify, onDataChanged],
  );

  const handleCreatePromo = useCallback(
    async (payload: {
      code: string;
      description: string;
      discountType: 'PERCENT' | 'FIXED';
      discountValue: number;
      minSubtotal: number;
      maxUses: number | null;
    }) => {
      try {
        await api.createPromo({...payload, active: true});
        notify('Promo code created');
        await loadAllAdminData();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Promo creation failed');
      }
    },
    [loadAllAdminData, notify],
  );

  const handleTogglePromo = useCallback(
    async (pr: PromoRecord) => {
      try {
        await api.updatePromo(pr.id, {active: !pr.active});
        notify(`${pr.code} ${pr.active ? 'paused' : 'activated'}`);
        await loadAllAdminData();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Promo update failed');
      }
    },
    [loadAllAdminData, notify],
  );

  const handleDeletePromo = useCallback(
    async (pr: PromoRecord) => {
      try {
        await api.deletePromo(pr.id);
        notify(`Deleted ${pr.code}`);
        await loadAllAdminData();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Promo delete failed');
      }
    },
    [loadAllAdminData, notify],
  );

  const handleOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      try {
        await api.updateOrderStatus(orderId, status);
        notify(`Order updated to ${status}`);
        await loadAllAdminData();
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Status update failed');
      }
    },
    [loadAllAdminData, notify],
  );

  const handleSelectHeroLayout = useCallback(
    async (layout: HeroLayout) => {
      setSavingLayout(layout);
      try {
        const updated = await api.updateSettings({heroLayout: layout});
        onChangeHeroLayout(updated.heroLayout);
        notify(`Storefront switched to ${layout.toUpperCase()}`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed to update layout');
      } finally {
        setSavingLayout(null);
      }
    },
    [notify, onChangeHeroLayout],
  );

  const selectedProduct = useMemo(
    () => products.find((p) => p.num === selectedProdNum) ?? products[0] ?? null,
    [products, selectedProdNum],
  );

  const navItems: ReadonlyArray<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutGrid;
    badge?: number;
  }> = [
    {id: 'overview', label: 'Overview', icon: LayoutGrid},
    {id: 'products', label: 'Products', icon: Package, badge: products.length},
    {id: 'inventory', label: 'Inventory', icon: Boxes},
    {id: 'orders', label: 'Orders', icon: Receipt, badge: orders.length},
    {id: 'promos', label: 'Promos', icon: Tag},
    {id: 'themes', label: 'Themes', icon: Palette},
    {id: 'layout', label: 'Hero Layout', icon: LayoutTemplate},
  ];

  const activeThemeRecord = useMemo(
    () => (activeAdminThemeName ? themes.find((t) => t.name === activeAdminThemeName) ?? null : null),
    [activeAdminThemeName, themes],
  );

  const adminThemeStyle = useMemo(
    () => buildAdminThemeStyle(activeThemeRecord),
    [activeThemeRecord],
  );

  if (!active) return null;

  return (
    <section
      id="view-admin"
      aria-label="AERO ATELIER Admin Studio"
      style={adminThemeStyle}
      className="fixed inset-0 z-70 bg-[var(--adm-bg)] text-[var(--adm-ink)] flex overflow-hidden font-[inherit] transition-colors duration-300"
    >
      {toast && (
        <div className="fixed right-6 bottom-6 z-120 py-2.5 px-4 rounded-xl bg-[var(--adm-card)] border border-[var(--adm-accent)]/50 text-[var(--adm-accent)] font-[family-name:var(--mono)] text-xs font-bold tracking-[0.04em] shadow-2xl">
          {toast}
        </div>
      )}

      {!authChecked ? (
        <div className="m-auto text-center">
          <AeroMonogram size={46} />
          <div className="mt-4 font-[family-name:var(--mono)] text-xs tracking-[0.16em] text-[var(--adm-muted)]">
            VERIFYING ADMIN SESSION...
          </div>
        </div>
      ) : !admin ? (
        <div className="m-auto w-[min(420px,92vw)]">
          <div className="rounded-2xl bg-[var(--adm-card)] border border-[var(--adm-border)] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
            <div className="flex items-center gap-3 mb-6">
              <AeroMonogram size={40} />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black tracking-[0.08em] text-[var(--adm-ink)]">
                    AERO ATELIER
                  </span>
                  <span className="font-[family-name:var(--mono)] text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-[var(--adm-surface-alt)] text-[var(--adm-muted)]">
                    ADMIN
                  </span>
                </div>
                <div className="text-xs text-[var(--adm-subtle)] mt-0.5">
                  Operations &amp; Catalog Studio
                </div>
              </div>
            </div>

            <h1 className="m-0 text-2xl font-black tracking-[-0.03em] text-[var(--adm-ink)]">
              Sign in
            </h1>
            <p className="mt-1 mb-6 text-xs text-[var(--adm-muted)]">
              Authenticate to manage silhouettes, 3D assets, inventory, orders, and storefront layout.
            </p>

            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div>
                <label className="block font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.1em] text-[var(--adm-muted)] mb-1.5">
                  EMAIL
                </label>
                <input
                  type="email"
                  required
                  placeholder="admin@aeroatelier.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={ADMIN_UI.input}
                />
              </div>
              <div>
                <label className="block font-[family-name:var(--mono)] text-[10px] font-bold tracking-[0.1em] text-[var(--adm-muted)] mb-1.5">
                  PASSWORD
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={ADMIN_UI.input}
                />
              </div>

              {loginError && (
                <div className="py-2 px-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-semibold text-red-500">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className={`${ADMIN_UI.btnPrimary} py-2.5 mt-1`}
              >
                {loginLoading ? 'Authenticating...' : 'Sign in to Studio →'}
              </button>
            </form>

            <button
              type="button"
              onClick={onOpenStorefront}
              className="mt-5 w-full border-0 bg-transparent text-xs font-semibold text-[var(--adm-subtle)] hover:text-[var(--adm-ink)] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Return to Storefront</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Collapsible Left Sidebar with Seamless Animated Cutout Active Tab */}
          <aside
            className={`h-full bg-[var(--adm-sidebar)] flex flex-col justify-between shrink-0 transition-[width,background-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
              sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
            }`}
          >
            <div>
              <div
                className={`h-16 flex items-center border-b border-[var(--adm-border-subtle)] ${
                  sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setTab('overview')}
                  title="AERO ATELIER Admin"
                  className="flex items-center gap-2.5 border-0 bg-transparent p-0 cursor-pointer text-left min-w-0"
                >
                  <AeroMonogram size={32} />
                  {!sidebarCollapsed && (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="text-[12px] font-black tracking-[0.06em] text-[var(--adm-ink)]">
                        AERO ATELIER
                      </span>
                      <span className="font-[family-name:var(--mono)] text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-[var(--adm-surface-alt)] text-[var(--adm-muted)]">
                        ADMIN
                      </span>
                    </div>
                  )}
                </button>

                {!sidebarCollapsed && (
                  <button
                    type="button"
                    title="Collapse sidebar"
                    onClick={() => setSidebarCollapsed(true)}
                    className="w-7 h-7 rounded-full border border-[var(--adm-border)] bg-[var(--adm-surface-alt)] text-[var(--adm-muted)] hover:text-[var(--adm-ink)] hover:bg-[var(--adm-hover)] grid place-items-center cursor-pointer transition-colors"
                  >
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {sidebarCollapsed && (
                <div className="flex justify-center pt-3 pb-1">
                  <button
                    type="button"
                    title="Expand sidebar"
                    onClick={() => setSidebarCollapsed(false)}
                    className="w-8 h-8 rounded-full border border-[var(--adm-border)] bg-[var(--adm-surface-alt)] text-[var(--adm-muted)] hover:text-[var(--adm-ink)] hover:bg-[var(--adm-hover)] grid place-items-center cursor-pointer transition-colors"
                  >
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <nav
                className={`py-4 flex flex-col gap-1.5 ${sidebarCollapsed ? 'px-2' : 'pl-3 pr-0'}`}
                aria-label="Admin sections"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isAct = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setTab(item.id)}
                      className={`relative flex items-center border-0 bg-transparent cursor-pointer font-[inherit] text-[13px] font-semibold transition-colors duration-200 ${
                        sidebarCollapsed
                          ? 'justify-center h-11 w-11 mx-auto rounded-full'
                          : 'justify-between pl-4 pr-5 py-3 w-full rounded-l-full'
                      } ${
                        isAct
                          ? sidebarCollapsed
                            ? 'text-[var(--adm-accent-ink)]'
                            : 'text-[var(--adm-accent)]'
                          : 'text-[var(--adm-muted)] hover:text-[var(--adm-ink)]'
                      }`}
                    >
                      {isAct &&
                        (sidebarCollapsed ? (
                          <motion.div
                            layoutId="adminActivePill"
                            transition={{type: 'spring', stiffness: 420, damping: 34, mass: 0.85}}
                            className="absolute inset-0 rounded-full bg-[var(--adm-accent)] shadow-[0_0_20px_var(--adm-accent-soft)] z-0"
                          />
                        ) : (
                          <motion.div
                            layoutId="adminActivePill"
                            transition={{type: 'spring', stiffness: 420, damping: 34, mass: 0.85}}
                            className="absolute inset-0 rounded-l-full bg-[var(--adm-bg)] z-0"
                          >
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 18 18"
                              className="absolute right-0 -top-[18px] w-[18px] h-[18px] pointer-events-none"
                            >
                              <path
                                d="M18 0 L18 18 L0 18 A18 18 0 0 0 18 0 Z"
                                fill="var(--adm-bg)"
                              />
                            </svg>
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 18 18"
                              className="absolute right-0 -bottom-[18px] w-[18px] h-[18px] pointer-events-none"
                            >
                              <path
                                d="M0 0 L18 0 L18 18 A18 18 0 0 0 0 0 Z"
                                fill="var(--adm-bg)"
                              />
                            </svg>
                          </motion.div>
                        ))}

                      {!isAct && (
                        <span
                          aria-hidden="true"
                          className={`absolute inset-0 z-0 opacity-0 hover:opacity-100 transition-opacity ${
                            sidebarCollapsed
                              ? 'rounded-full bg-[var(--adm-hover)]'
                              : 'mr-3 rounded-full bg-[var(--adm-hover)]'
                          }`}
                        />
                      )}

                      <span className="relative z-10 flex items-center gap-3 min-w-0">
                        <Icon className="w-[17px] h-[17px] shrink-0" />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && item.badge !== undefined && (
                        <span
                          className={`relative z-10 font-[family-name:var(--mono)] [font-variant-numeric:tabular-nums] text-[10.5px] font-bold px-2 py-0.5 rounded-full transition-colors ${
                            isAct
                              ? 'bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]'
                              : 'bg-[var(--adm-surface-alt)] text-[var(--adm-muted)]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="p-2.5 border-t border-[var(--adm-border-subtle)] flex flex-col gap-1.5">
              <button
                type="button"
                title="View live storefront"
                onClick={onOpenStorefront}
                className={`flex items-center rounded-xl border-0 bg-transparent text-[var(--adm-muted)] hover:text-[var(--adm-ink)] hover:bg-[var(--adm-hover)] cursor-pointer text-[12.5px] font-semibold transition-colors ${
                  sidebarCollapsed ? 'justify-center h-9 w-9 mx-auto' : 'gap-2.5 px-3 py-2 w-full'
                }`}
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && <span>View Storefront</span>}
              </button>

              <div
                className={`flex items-center pt-2 mt-1 border-t border-[var(--adm-border-subtle)] ${
                  sidebarCollapsed ? 'flex-col gap-2' : 'justify-between px-2'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[var(--adm-accent-soft)] border border-[var(--adm-accent)]/40 text-[var(--adm-accent)] font-[family-name:var(--mono)] text-xs font-extrabold grid place-items-center shrink-0">
                    {admin.name.slice(0, 2).toUpperCase()}
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--adm-ink)] truncate">
                        {admin.name}
                      </div>
                      <div className="text-[10.5px] text-[var(--adm-subtle)] truncate">
                        {admin.email}
                      </div>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  title="Sign out"
                  onClick={handleLogout}
                  className="w-7 h-7 rounded-lg border-0 bg-transparent text-[var(--adm-subtle)] hover:text-red-500 hover:bg-red-500/10 grid place-items-center cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </aside>

          {/* Right Full-Width Workspace */}
          <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-[var(--adm-bg)] transition-colors duration-300">
            <header className="h-16 px-7 bg-[var(--adm-bg)] border-b border-[var(--adm-border-subtle)] flex items-center justify-between gap-4 shrink-0 transition-colors duration-300">
              <div className="flex items-center gap-3">
                <h1 className="m-0 text-lg font-extrabold tracking-[-0.02em] text-[var(--adm-ink)] capitalize">
                  {tab === 'layout' ? 'Hero Layout' : tab}
                </h1>
                <span className="font-[family-name:var(--mono)] text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-500 border border-emerald-500/25">
                  LIVE DB
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCmdOpen(true)}
                  className={`${ADMIN_UI.btnGhost} gap-2.5 px-3`}
                  title="Open command palette (Ctrl+K)"
                >
                  <Search className="w-3.5 h-3.5 opacity-75" />
                  <span className="text-[var(--adm-muted)] small:hidden">Quick command...</span>
                  <kbd className="font-[family-name:var(--mono)] text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--adm-input)] border border-[var(--adm-border)] text-[var(--adm-subtle)]">
                    Ctrl K
                  </kbd>
                </button>
                <button
                  type="button"
                  onClick={loadAllAdminData}
                  className={ADMIN_UI.btnGhost}
                  title="Sync with database"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span className="small:hidden">Sync</span>
                </button>
                <button type="button" onClick={openCreateDrawer} className={ADMIN_UI.btnPrimary}>
                  <Plus className="w-4 h-4" />
                  <span>New Silhouette</span>
                </button>
              </div>
            </header>

            {/* Full-Width Content Container with Smooth Animated Tab Transitions */}
            <div className="flex-1 min-h-0 w-full p-6 overflow-hidden max-[1100px]:overflow-y-auto">
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  exit={{opacity: 0, y: -6}}
                  transition={{duration: 0.18, ease: [0.22, 1, 0.36, 1]}}
                  className="w-full h-full min-h-0"
                >
                  {tab === 'overview' && stats && (
                <AdminOverviewTab
                  stats={stats}
                  products={products}
                  orders={orders}
                  onGoOrders={() => setTab('orders')}
                  onGoInventory={() => setTab('inventory')}
                  onInspectProduct={(p) => {
                    populateInspector(p);
                    setTab('products');
                  }}
                />
              )}

              {tab === 'products' && (
                <AdminProductsTab
                  products={products}
                  themes={themes}
                  sizes={sizes}
                  selectedProduct={selectedProduct}
                  inspectorForm={inspectorForm}
                  inspectorStock={inspectorStock}
                  savingInspector={savingInspector}
                  uploadingImage={uploadingImage}
                  uploadingModel={uploadingModel}
                  generating3D={
                    generating3D?.target === 'inspector'
                      ? {progress: generating3D.progress, status: generating3D.status}
                      : null
                  }
                  onSelectProduct={populateInspector}
                  onChangeInspectorForm={(patch) => setInspectorForm((f) => ({...f, ...patch}))}
                  onChangeInspectorStock={(us, stock) =>
                    setInspectorStock((s) => ({...s, [us]: stock}))
                  }
                  onUploadAsset={(file, kind) => handleUploadAsset(file, kind, 'inspector')}
                  onGenerate3D={() =>
                    handleGenerate3D('inspector', inspectorForm.url, inspectorForm.model)
                  }
                  onSaveInspector={handleSaveInspector}
                  onDeleteProduct={handleDeleteProduct}
                />
              )}

              {tab === 'inventory' && (
                <AdminInventoryTab
                  products={products}
                  sizes={sizes}
                  invProdId={invProdId}
                  invDraft={invDraft}
                  savingInv={savingInv}
                  onSelectProduct={selectInventoryProduct}
                  onChangeStock={(us, val) => setInvDraft((d) => ({...d, [us]: val}))}
                  onSetAll12={() => {
                    const next: Record<string, number> = {};
                    sizes.forEach((s) => (next[s.us] = 12));
                    setInvDraft(next);
                  }}
                  onSave={handleSaveInventory}
                />
              )}

              {tab === 'orders' && (
                <AdminOrdersTab orders={orders} onUpdateStatus={handleOrderStatus} />
              )}

              {tab === 'promos' && (
                <AdminPromosTab
                  promos={promos}
                  onCreatePromo={handleCreatePromo}
                  onTogglePromo={handleTogglePromo}
                  onDeletePromo={handleDeletePromo}
                />
              )}

              {tab === 'themes' && (
                <AdminThemesTab
                  themes={themes}
                  activeThemeName={activeAdminThemeName}
                  onCreate={() => {
                    setEditingThemeName(null);
                    setThemeForm(DEFAULT_THEME_FORM);
                    setThemeModalOpen(true);
                  }}
                  onEdit={(t) => {
                    setEditingThemeName(t.name);
                    setThemeForm({
                      name: t.name,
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
                      dark: Boolean(t.dark),
                    });
                    setThemeModalOpen(true);
                  }}
                  onApply={(name) => handleApplyAdminTheme(name)}
                  onResetDefault={() => handleApplyAdminTheme(null)}
                  onDelete={handleDeleteTheme}
                />
              )}

                  {tab === 'layout' && (
                    <AdminLayoutTab
                      heroLayout={heroLayout}
                      savingLayout={savingLayout}
                      onSelectLayout={handleSelectHeroLayout}
                      onOpenStorefront={onOpenStorefront}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </main>

          <AdminCommandPalette
            open={cmdOpen}
            products={products}
            themes={themes}
            onClose={() => setCmdOpen(false)}
            onNavigate={(nextTab) => setTab(nextTab)}
            onInspectProduct={(p) => {
              populateInspector(p);
              setTab('products');
            }}
            onApplyTheme={(name) => handleApplyAdminTheme(name)}
            onSelectHeroLayout={handleSelectHeroLayout}
            onCreateProduct={openCreateDrawer}
            onSync={loadAllAdminData}
            onOpenStorefront={onOpenStorefront}
          />

          {creatingDrawerOpen && (
            <CreateSilhouetteDrawer
              form={createForm}
              themes={themes}
              generating3D={
                generating3D?.target === 'create'
                  ? {progress: generating3D.progress, status: generating3D.status}
                  : null
              }
              onChange={(patch) => setCreateForm((f) => ({...f, ...patch}))}
              onUploadAsset={(file, kind) => handleUploadAsset(file, kind, 'create')}
              onGenerate3D={() => handleGenerate3D('create', createForm.url, createForm.model)}
              onClose={() => setCreatingDrawerOpen(false)}
              onSubmit={handleCreateProduct}
            />
          )}

          {themeModalOpen && (
            <ThemeEditorModal
              editingThemeName={editingThemeName}
              form={themeForm}
              onChange={(patch) => setThemeForm((f) => ({...f, ...patch}))}
              onClose={() => setThemeModalOpen(false)}
              onSubmit={handleSaveTheme}
            />
          )}
        </>
      )}
    </section>
  );
}
