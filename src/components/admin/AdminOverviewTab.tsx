import {motion} from 'motion/react';
import {memo, useMemo} from 'react';
import type {AdminStats, OrderRecord} from '../../api/client';
import type {Product} from '../../data/shoes';
import {FitImage} from '../FitImage';
import {
  ADMIN_UI,
  AnimatedNumber,
  KpiSparkline,
  RevenuePipelineChart,
  STATUS_STYLE,
} from './shared';

interface AdminOverviewTabProps {
  stats: AdminStats;
  products: readonly Product[];
  orders: readonly OrderRecord[];
  onGoOrders: () => void;
  onGoInventory: () => void;
  onInspectProduct: (p: Product) => void;
}

export const AdminOverviewTab = memo(function AdminOverviewTab({
  stats,
  products,
  orders,
  onGoOrders,
  onGoInventory,
  onInspectProduct,
}: AdminOverviewTabProps) {
  const lowStockAlerts = useMemo(() => {
    const alerts: Array<{product: Product; us: string; stock: number}> = [];
    for (const p of products) {
      for (const inv of p.inventory || []) {
        if (inv.stock <= 4) alerts.push({product: p, us: inv.us, stock: inv.stock});
      }
    }
    return alerts.sort((a, b) => a.stock - b.stock);
  }, [products]);

  const kpis = [
    {
      id: 'rev',
      label: 'Total Revenue',
      num: stats.totalRevenue,
      prefix: '$',
      suffix: '',
      badge: `${stats.totalUnitsSold} units sold`,
      data: [220, 310, 290, 460, 520, stats.totalRevenue || 680],
    },
    {
      id: 'ord',
      label: 'Total Orders',
      num: stats.totalOrders,
      prefix: '',
      suffix: '',
      badge: `${stats.statusBreakdown.DELIVERED || 0} delivered`,
      data: [1, 2, 2, 3, 4, Math.max(1, stats.totalOrders)],
    },
    {
      id: 'cat',
      label: 'Active Silhouettes',
      num: stats.activeProductsCount,
      prefix: '',
      suffix: `/${stats.productsCount}`,
      badge: `${stats.themesCount} themes`,
      data: [12, 12, 14, 15, 16, stats.activeProductsCount || 16],
    },
    {
      id: 'low',
      label: 'Low Stock SKUs',
      num: stats.lowStockSkus,
      prefix: '',
      suffix: '',
      badge: `${stats.activePromosCount} active promos`,
      data: [18, 22, 25, 29, 34, Math.max(1, stats.lowStockSkus)],
    },
  ];

  return (
    <div className="w-full h-full flex flex-col gap-5 min-h-0 max-[1100px]:h-auto">
      <div className="grid grid-cols-4 gap-4 shrink-0 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1">
        {kpis.map((kpi, idx) => (
          <motion.div
            key={kpi.id}
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.28, delay: idx * 0.045, ease: [0.22, 1, 0.36, 1]}}
            className={`${ADMIN_UI.card} flex flex-col justify-between gap-3 hover:border-[var(--adm-accent)]/40 transition-colors`}
          >
            <div className="text-xs font-medium text-[var(--adm-muted)]">{kpi.label}</div>
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-[28px] font-black tracking-[-0.04em] leading-none text-[var(--adm-ink)] [font-variant-numeric:tabular-nums]">
                  <AnimatedNumber value={kpi.num} prefix={kpi.prefix} suffix={kpi.suffix} />
                </div>
                <span className="inline-block mt-2 font-[family-name:var(--mono)] text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/12 text-emerald-500">
                  {kpi.badge}
                </span>
              </div>
              <KpiSparkline id={kpi.id} data={kpi.data} />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)] gap-5 shrink-0 max-[1024px]:grid-cols-1">
        <div className={`${ADMIN_UI.card} flex flex-col min-h-[260px]`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="m-0 text-sm font-bold text-[var(--adm-ink)]">
                Revenue &amp; Order Pipeline
              </h2>
              <p className="m-0 text-xs text-[var(--adm-subtle)] mt-0.5">
                Hover points to inspect individual order revenue
              </p>
            </div>
            <span className="font-[family-name:var(--mono)] text-[10px] font-bold px-2.5 py-1 rounded-full bg-[var(--adm-accent-soft)] text-[var(--adm-accent)]">
              ${stats.totalRevenue.toLocaleString()} TOTAL
            </span>
          </div>
          <div className="flex-1 min-h-0">
            <RevenuePipelineChart orders={orders} />
          </div>
        </div>

        <div className={`${ADMIN_UI.card} flex flex-col h-[268px] p-0 overflow-hidden`}>
          <div className="px-5 py-4 border-b border-[var(--adm-border-subtle)] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <h2 className="m-0 text-sm font-bold text-[var(--adm-ink)]">Low Stock Alerts</h2>
              <span className="font-[family-name:var(--mono)] text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500">
                {lowStockAlerts.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onGoInventory}
              className="border-0 bg-transparent text-xs font-semibold text-[var(--adm-accent)] cursor-pointer hover:underline"
            >
              Manage →
            </button>
          </div>

          <div className={`flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col gap-2 ${ADMIN_UI.scrollList}`}>
            {lowStockAlerts.length === 0 ? (
              <div className="m-auto text-xs text-[var(--adm-subtle)]">
                All sizes healthy in stock
              </div>
            ) : (
              lowStockAlerts.map((a) => (
                <div
                  key={`${a.product.num}-${a.us}`}
                  onClick={() => onInspectProduct(a.product)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--adm-surface-alt)] border border-[var(--adm-border-subtle)] hover:border-[var(--adm-accent)]/50 cursor-pointer transition-colors shrink-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 border border-black/5">
                      <div className="w-full">
                        <FitImage
                          product={a.product}
                          width={a.product.w === 3504 ? 1200 : 320}
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold text-[var(--adm-ink)] truncate">
                        {a.product.model}
                      </div>
                      <div className="text-[10.5px] text-[var(--adm-subtle)]">#{a.product.num}</div>
                    </div>
                  </div>
                  <span
                    className={`font-[family-name:var(--mono)] text-[10px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap ${
                      a.stock <= 2
                        ? 'bg-red-500/15 text-red-500 border-red-500/30'
                        : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                    }`}
                  >
                    US {a.us} — {a.stock} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className={`${ADMIN_UI.card} flex-1 min-h-[210px] flex flex-col p-0 overflow-hidden`}>
        <div className="px-5 py-3.5 border-b border-[var(--adm-border-subtle)] flex items-center justify-between shrink-0">
          <h2 className="m-0 text-sm font-bold text-[var(--adm-ink)]">Recent Orders</h2>
          <button
            type="button"
            onClick={onGoOrders}
            className="border-0 bg-transparent text-xs font-semibold text-[var(--adm-accent)] cursor-pointer hover:underline"
          >
            View all ({orders.length}) →
          </button>
        </div>

        <div className={`flex-1 min-h-0 overflow-y-auto ${ADMIN_UI.scrollList}`}>
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="sticky top-0 z-10 bg-[var(--adm-card)]">
              <tr className="border-b border-[var(--adm-border)] text-[11px] font-semibold text-[var(--adm-subtle)]">
                <th className="py-2.5 pl-5 pr-4">Order #</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Silhouette</th>
                <th className="py-2.5 pr-4">Total</th>
                <th className="py-2.5 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr
                  key={ord.id}
                  className="border-b border-[var(--adm-border-subtle)] hover:bg-[var(--adm-hover)]"
                >
                  <td className="py-3 pl-5 pr-4 font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)]">
                    #{ord.orderNumber}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-[var(--adm-ink)]">
                    {ord.customerName}
                  </td>
                  <td className="py-3 pr-4 text-[var(--adm-muted)]">
                    {ord.items
                      .map((i) => `${i.productModel} (US ${i.sizeUs}) ×${i.qty}`)
                      .join(', ')}
                  </td>
                  <td className="py-3 pr-4 font-[family-name:var(--mono)] font-bold text-[var(--adm-ink)]">
                    ${ord.total}
                  </td>
                  <td className="py-3 pr-5 text-right">
                    <span
                      className={`inline-block font-[family-name:var(--mono)] text-[10.5px] font-bold px-2.5 py-1 rounded-full border ${STATUS_STYLE[ord.status]}`}
                    >
                      {ord.status.replace('_', ' ')}
                    </span>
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
