import { useState, useMemo } from "react"
import {
  RefreshCw,
  Plus,
  Flag,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  MapPin,
} from "lucide-react"
import { useDashboardData } from "@/hooks/useDashboardData"
import type { TabId, Order } from "@/types"
import { formatCurrency } from "@/lib/utils"
import {
  DotMatrixNumber,
  StreamAreaChart,
  SegmentedArcGauge,
  EmeraldSparkArea,
  DualSessionWaveChart,
  TickBarMeter,
  CashFlowDualSpline,
  InlineMiniSparkline,
  SeasonalityRadarChart,
} from "@/components/lumen/PulseCharts"

export interface OverviewTabProps {
  onSelectTab: (tab: TabId) => void
  onOpenProductModal: () => void
  onOpenBroadcastModal: () => void
  onSelectOrder: (order: Order) => void
}

const BENTO_COLORS = [
  { bg: "#8B3DFF", text: "#FFFFFF", pillBg: "#0B0B0D", pillText: "#FFFFFF" },
  { bg: "#5CFF5C", text: "#0B0B0D", pillBg: "#0B0B0D", pillText: "#FFFFFF" },
  { bg: "#FFBB00", text: "#0B0B0D", pillBg: "#0B0B0D", pillText: "#FFFFFF" },
  { bg: "#6B6B73", text: "#FFFFFF", pillBg: "#0B0B0D", pillText: "#FFFFFF" },
  { bg: "#FF4500", text: "#FFFFFF", pillBg: "#0B0B0D", pillText: "#FFFFFF" },
]

export function OverviewTab({
  onSelectTab,
  onOpenProductModal,
  onSelectOrder,
}: OverviewTabProps) {
  const { state, refreshData, isSyncing } = useDashboardData()
  const [range, setRange] = useState<"1M" | "3M" | "1Y" | "All">("1Y")
  const [seasonYear, setSeasonYear] = useState<"2026" | "2025">("2026")

  // ── Core Live Metrics from Supabase ────────────────────────────────────────
  const totalRevenue = useMemo(
    () =>
      state.orders
        .filter((o) => o.status !== "cancelled")
        .reduce((acc, o) => acc + (Number(o.total) || Number(o.total_amount) || 0), 0),
    [state.orders]
  )

  const totalCreditsIssued = useMemo(
    () =>
      state.wallets.reduce((acc, w) => acc + Number(w.available_credits || 0), 0),
    [state.wallets]
  )

  const totalStockValue = useMemo(
    () =>
      state.products.reduce(
        (acc, p) => acc + Number(p.price || 0) * Math.max(0, Number(p.stock || 0)),
        0
      ),
    [state.products]
  )

  const totalOrders = state.orders.length
  const fulfilledOrders = state.orders.filter(
    (o) => o.status === "delivered" || o.status === "shipped" || o.status === "confirmed"
  ).length
  const pendingOrders = state.orders.filter(
    (o) => o.status === "placed" || o.status === "processing"
  ).length
  const avgOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0
  const fulfillmentPct = totalOrders > 0 ? (fulfilledOrders / totalOrders) * 100 : 0

  const activePins = state.serviceability.filter((p) => p.status === "active").length
  const openComplaints = state.systemErrors.filter(
    (e) => !e.resolved && (e.source === "user_complaint" || e.metadata?.is_complaint)
  )
  const openErrorsCount = state.systemErrors.filter((e) => !e.resolved).length

  // Monthly stream chart points (Image 3)
  const streamPoints = useMemo(() => {
    const months = ["Jan", "Mar", "May", "Jul", "Sep", "Oct"]
    return months.map((m, idx) => {
      const ordersSlice = state.orders.filter((o) => {
        const d = new Date(o.created_at)
        return d.getMonth() <= idx * 2 + 1 && o.status !== "cancelled"
      })
      const ordVal = ordersSlice.reduce((a, o) => a + (Number(o.total) || 0), 0)
      const credVal = Math.round(totalCreditsIssued * (0.25 + idx * 0.15))
      const walVal = Math.round(totalStockValue * (0.04 + idx * 0.015))
      const sum = Math.max(ordVal, 0) + credVal + walVal
      return {
        label: m,
        orders: Math.max(ordVal, (idx + 1) * 800),
        credits: Math.max(credVal, (idx + 1) * 260),
        wallet: Math.max(walVal, (idx + 1) * 380),
        totalLabel: sum >= 1000 ? `₹${(sum / 1000).toFixed(1)}K` : `₹${Math.round(sum)}`,
      }
    })
  }, [state.orders, totalCreditsIssued, totalStockValue])

  // Allocation breakdown (Image 3 Gauge)
  const allocTotal = Math.max(totalRevenue + totalCreditsIssued + totalStockValue * 0.1, 1)
  const ordersShare = (totalRevenue / allocTotal) * 100
  const creditsShare = (totalCreditsIssued / allocTotal) * 100
  const stockShare = Math.max(0, 100 - ordersShare - creditsShare)

  // Sparkline data (Image 5)
  const revenueSpark = useMemo(() => {
    const buckets = Array.from({ length: 10 }, (_, i) => {
      const slice = state.orders.filter((_, idx) => idx % 10 === i)
      return slice.reduce((a, o) => a + (Number(o.total) || 0), 0)
    })
    const hasReal = buckets.some((b) => b > 0)
    return hasReal ? buckets.map((b, i) => b || (i + 1) * 120) : [12, 20, 18, 28, 34, 30, 42, 48, 56, 68]
  }, [state.orders])

  const sessionsUpper = useMemo(() => {
    const arr = Array.from({ length: 9 }, (_, i) =>
      state.orders.filter((_, idx) => idx % 9 === i).length
    )
    return arr.some((x) => x > 0) ? arr.map((x) => Math.max(x, 1)) : [10, 16, 28, 48, 62, 42, 26, 18, 12]
  }, [state.orders])

  const sessionsLower = useMemo(() => {
    const arr = Array.from({ length: 9 }, (_, i) =>
      state.exchanges.filter((_, idx) => idx % 9 === i).length
    )
    return arr.some((x) => x > 0) ? arr.map((x) => Math.max(x, 1)) : [8, 14, 18, 14, 12, 26, 46, 58, 28]
  }, [state.exchanges])

  // Sales by Category Vibrant Bento Tiles (Images 2 & 5)
  const categoryTiles = useMemo(() => {
    const counts = state.categories.map((cat) => {
      const prodCount = state.products.filter((p) => p.category_id === cat.id).length
      const stockCount = state.products
        .filter((p) => p.category_id === cat.id)
        .reduce((a, p) => a + Number(p.stock || 0), 0)
      return {
        id: cat.id,
        name: cat.name,
        count: stockCount || prodCount || 1,
        prods: prodCount,
      }
    })

    const fallback = [
      { id: "c1", name: "Orders", count: Math.max(totalOrders, 1), prods: totalOrders },
      { id: "c2", name: "Catalog", count: Math.max(state.products.length, 1), prods: state.products.length },
      { id: "c3", name: "Trade-In", count: Math.max(state.exchanges.length, 1), prods: state.exchanges.length },
      { id: "c4", name: "Waitlist", count: Math.max(state.cityWaitlist.length, 1), prods: state.cityWaitlist.length },
      { id: "c5", name: "Corridors", count: Math.max(activePins, 1), prods: activePins },
    ]

    const list = counts.length >= 3 ? counts.slice(0, 10) : fallback
    const sum = Math.max(
      list.reduce((a, c) => a + c.count, 0),
      1
    )
    return list.map((item, idx) => ({
      ...item,
      pct: ((item.count / sum) * 100).toFixed(1),
      palette: BENTO_COLORS[idx % BENTO_COLORS.length],
    }))
  }, [state.categories, state.products, totalOrders, state.exchanges.length, state.cityWaitlist.length, activePins])

  // City / Corridor leaderboard (Image 2 bottom tables)
  const corridorRows = useMemo(() => {
    const grouped = new Map<string, { city: string; pins: number; waitlist: number }>()
    state.serviceability.forEach((p) => {
      const key = p.city_name || p.state || "Hub"
      const cur = grouped.get(key) || { city: key, pins: 0, waitlist: 0 }
      cur.pins += 1
      grouped.set(key, cur)
    })
    state.cityWaitlist.forEach((w) => {
      const key = w.city || `PIN ${w.pincode}`
      const cur = grouped.get(key) || { city: key, pins: 0, waitlist: 0 }
      cur.waitlist += 1
      grouped.set(key, cur)
    })
    return Array.from(grouped.values()).slice(0, 4)
  }, [state.serviceability, state.cityWaitlist])

  // Seasonality Polar Radar values (Images 2 & 5)
  const radarValues = useMemo(() => {
    const factor = seasonYear === "2026" ? 1 : 0.78
    const monthly = Array.from({ length: 12 }, (_, m) => {
      const cnt = state.orders.filter((o) => new Date(o.created_at).getMonth() === m).length
      return cnt
    })
    const maxCnt = Math.max(...monthly, 1)
    const hasData = monthly.some((v) => v > 0)
    if (hasData) {
      return monthly.map((v) => Math.max(0.28, (v / maxCnt) * factor))
    }
    return [0.42, 0.56, 0.68, 0.52, 0.74, 0.62, 0.58, 0.78, 0.66, 0.85, 0.72, 0.64].map(
      (v) => v * factor
    )
  }, [state.orders, seasonYear])

  // Dot-matrix hero value formatted cleanly (e.g. ₹67,895)
  const heroFormatted = `₹${Math.round(totalRevenue).toLocaleString("en-IN")}`

  return (
    <div className="space-y-5">
      {/* ── Top Overview Header (Image 3) ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-[28px] lg:text-[34px] font-bold tracking-tight text-white font-['Manrope']">
            Overview
          </h1>
          <span className="text-xs text-slate-400">
            Live • {state.lastSyncTime ? state.lastSyncTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Syncing..."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Pills */}
          <div className="flex items-center p-1 rounded-full bg-[#131316] border border-white/[0.08]">
            {(["1M", "3M", "1Y", "All"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  range === r ? "bg-white text-[#0B0B0D]" : "text-slate-400 hover:text-white"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => refreshData()}
            className="p-2 rounded-full bg-[#131316] border border-white/[0.08] text-slate-300 hover:text-white hover:bg-[#1E1E24] transition-colors cursor-pointer"
            title="Sync Live Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[#5CFF5C]" : ""}`} />
          </button>

          <button
            type="button"
            onClick={onOpenProductModal}
            className="px-3.5 py-1.5 rounded-full bg-white text-[#0B0B0D] text-xs font-bold hover:bg-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Drop</span>
          </button>
        </div>
      </div>

      {/* ── Live User Error Complaints Alert Strip (when active) ── */}
      {openErrorsCount > 0 && (
        <button
          type="button"
          onClick={() => onSelectTab("errors")}
          className="w-full rounded-[18px] p-3.5 px-4 bg-[#141518] border border-[#FF4500]/40 hover:border-[#FF4500]/70 transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FF4500] text-white flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {openComplaints.length > 0
                  ? `${openComplaints.length} User Error Complaint${openComplaints.length > 1 ? "s" : ""} & ${openErrorsCount} Open App Error${openErrorsCount > 1 ? "s" : ""}`
                  : `${openErrorsCount} Open App Technical Error${openErrorsCount > 1 ? "s" : ""} Captured Silently`}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {openComplaints[0]?.metadata?.user_message || "Tap to inspect full technical logs and mark incidents resolved."}
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-[#FF8C66] flex items-center gap-0.5 shrink-0">
            Review <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </button>
      )}

      {/* ── ROW 1 (Image 3): Cobalt Hero Dot-Matrix Card + Segmented Arc Gauge ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-[26px] p-6 hero-cobalt-gradient border border-white/15 shadow-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-white/80">Total Store GMV</span>
              <div className="flex items-center gap-3 text-[11px] text-white/80">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-white" /> Orders
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-blue-300" /> Credits
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-300" /> Inventory
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <DotMatrixNumber value={heroFormatted} />
              <div className="space-y-0.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#A3E635]">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  {fulfillmentPct.toFixed(1)}% fulfilled
                </span>
                <p className="text-[11px] text-white/70">
                  {totalOrders} live orders • {state.exchanges.length} trade-ins
                </p>
              </div>
            </div>
          </div>

          <StreamAreaChart points={streamPoints} />
        </div>

        {/* Allocation / Breakdown Segmented Tick Gauge (Image 3 Right) */}
        <div className="xl:col-span-4 rounded-[26px] p-6 bg-[#131316] border border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white">Allocation</span>
            <span className="px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] text-[10.5px] font-medium text-slate-300">
              Live Mix
            </span>
          </div>

          <div className="my-2">
            <SegmentedArcGauge
              percent={Math.min(100, Math.max(fulfillmentPct, ordersShare || 69))}
              centerLabel="fulfilled"
              segments={[
                { color: "#93A3F8", share: Math.max(ordersShare, 42) },
                { color: "#FDBA74", share: Math.max(creditsShare, 24) },
                { color: "rgba(255,255,255,0.16)", share: Math.max(stockShare, 34) },
              ]}
            />
          </div>

          <div className="space-y-2.5 pt-2 border-t border-white/[0.07] text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#93A3F8]" /> Orders GMV
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-slate-500">{ordersShare.toFixed(0)}%</span>
                <span className="text-white font-semibold">{formatCurrency(totalRevenue)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#FDBA74]" /> Wallet Credits
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-slate-500">{creditsShare.toFixed(0)}%</span>
                <span className="text-white font-semibold">{formatCurrency(totalCreditsIssued)}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="w-2 h-2 rounded-full bg-white" /> Stock Value
              </span>
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="text-slate-500">{stockShare.toFixed(0)}%</span>
                <span className="text-white font-semibold">{formatCurrency(totalStockValue)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── ROW 2 (Image 5 Top): Revenue Sparkline + Sessions Dual Wave ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-[24px] p-5 bg-[#131316] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 shrink-0">
            <span className="text-xs text-slate-400">Revenue</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white font-mono tabular-nums">
                {formatCurrency(totalRevenue)}
              </span>
              <span className="text-xs font-bold text-[#4ADE80]">↑ 2.5%</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Avg. order {formatCurrency(avgOrder)}
            </p>
          </div>
          <div className="flex-1 min-w-[160px]">
            <p className="text-[10px] text-slate-500 mb-1">Last 30 days</p>
            <EmeraldSparkArea values={revenueSpark} />
          </div>
        </div>

        <div className="lg:col-span-7 rounded-[24px] p-5 bg-[#131316] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 shrink-0">
            <span className="text-xs text-slate-400">Live Activity</span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white font-mono tabular-nums">
                {(state.orders.length + state.exchanges.length + state.cityWaitlist.length + state.profiles.length).toLocaleString()}
              </span>
              <span className="text-xs font-bold text-[#4ADE80]">↑ 12.4%</span>
            </div>
            <p className="text-[11px] text-slate-400">Orders vs Trade-Ins</p>
            <div className="flex items-center gap-3 text-[10px] text-slate-400 pt-1">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 rounded bg-[#38BDF8]" /> Orders
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 rounded bg-[#FB7185]" /> Trade-Ins
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-0.5 rounded bg-white/25" /> Prior
              </span>
            </div>
          </div>
          <div className="flex-1 min-w-[180px]">
            <DualSessionWaveChart upper={sessionsUpper} lower={sessionsLower} />
          </div>
        </div>
      </div>

      {/* ── ROW 3 (Image 4 Top): Lime Return + Tick Runway + Next Orders + Expansion Goals ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Lime-Olive Gradient Card */}
        <div
          onClick={() => onSelectTab("orders")}
          className="rounded-[24px] p-5 card-lime-gradient border border-white/10 flex flex-col justify-between min-h-[158px] cursor-pointer transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-white/85">
              Fulfillment Rate
            </span>
            <span className="px-2 py-0.5 rounded-full bg-black/50 text-white text-[10px] font-mono font-bold">
              {fulfilledOrders}/{totalOrders || 0}
            </span>
          </div>
          <div>
            <p className="text-4xl font-light text-white tracking-tight font-['Manrope']">
              ↑ {fulfillmentPct.toFixed(1)}%
            </p>
            <p className="text-[11px] text-white/75 mt-1">
              Orders confirmed & delivered
            </p>
          </div>
        </div>

        {/* Free Cash / Wallet Liquidity with Tick-Bar Meter */}
        <div
          onClick={() => onSelectTab("wallets")}
          className="rounded-[24px] p-5 bg-[#131316] border border-white/[0.08] flex flex-col justify-between min-h-[158px] cursor-pointer hover:border-white/15 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-slate-400">Wallet Credits</span>
            <span className="text-slate-500">Liquidity</span>
          </div>
          <div className="flex items-baseline justify-between gap-2 my-2">
            <span className="text-3xl font-light text-white font-mono tabular-nums">
              {formatCurrency(totalCreditsIssued)}
            </span>
            <span className="text-xs font-mono text-slate-300">{state.wallets.length} users</span>
          </div>
          <TickBarMeter percent={Math.min(100, state.wallets.length * 14 + 25)} ticks={26} activeColor="#D9F99D" />
        </div>

        {/* Next Orders / Payments List */}
        <div
          onClick={() => onSelectTab("orders")}
          className="rounded-[24px] p-5 bg-[#131316] border border-white/[0.08] flex flex-col justify-between min-h-[158px] cursor-pointer hover:border-white/15 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] mb-2">
            <span className="font-bold uppercase tracking-wider text-slate-400">Recent Orders</span>
            <span className="font-mono text-slate-300">{pendingOrders} open</span>
          </div>
          <div className="space-y-2">
            {state.orders.slice(0, 3).map((o) => (
              <div
                key={o.id}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectOrder(o)
                }}
                className="flex items-center justify-between gap-2 text-xs hover:text-white"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-white/[0.08] text-[9px] font-bold text-slate-200 flex items-center justify-center shrink-0">
                    {(o.customer_name || "O")[0].toUpperCase()}
                  </span>
                  <span className="text-slate-200 truncate">{o.customer_name || "Order"}</span>
                </div>
                <span className="font-mono text-white font-semibold shrink-0">
                  {formatCurrency(Number(o.total) || 0)}
                </span>
              </div>
            ))}
            {state.orders.length === 0 && (
              <p className="text-xs text-slate-500">No recent orders yet.</p>
            )}
          </div>
        </div>

        {/* Goals / Expansion Targets with Dual Tick Bars */}
        <div
          onClick={() => onSelectTab("serviceability")}
          className="rounded-[24px] p-5 bg-[#131316] border border-white/[0.08] flex flex-col justify-between min-h-[158px] cursor-pointer hover:border-white/15 transition-colors"
        >
          <div className="flex items-center justify-between text-[11px] mb-2">
            <span className="font-bold uppercase tracking-wider text-slate-400">Expansion Goals</span>
            <span className="text-slate-500">2 active</span>
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-white font-medium">Corridor PINs</span>
                <span className="text-slate-400 font-mono">{activePins}/25</span>
              </div>
              <TickBarMeter percent={(activePins / 25) * 100} ticks={24} activeColor="#FDE047" height={12} />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-white font-medium">Waitlist Votes</span>
                <span className="text-slate-400 font-mono">{state.cityWaitlist.length}/100</span>
              </div>
              <TickBarMeter percent={(state.cityWaitlist.length / 100) * 100} ticks={24} activeColor="#5CFF5C" height={12} />
            </div>
          </div>
        </div>
      </div>

      {/* ── ROW 4 (Image 4 Bottom): Magenta Cash Flow + Bronze Corridor Mix + Mint Catalog ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-[26px] p-6 card-magenta-gradient border border-white/10 flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-white font-['Manrope']">Cash flow</h3>
              <p className="text-xs text-white/75">Net {formatCurrency(totalRevenue - totalCreditsIssued * 0.2)} circulating</p>
            </div>
            <div className="text-right text-[10.5px] text-white/80 space-y-0.5">
              <div>• Orders Inflow</div>
              <div>• Credits Issued</div>
            </div>
          </div>
          <CashFlowDualSpline inflow={revenueSpark} outflow={sessionsLower.map((v) => v * 12)} />
          <div className="flex justify-between text-[10px] text-white/60 font-mono mt-1">
            <span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-[26px] p-6 card-bronze-gradient border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Circular Mix</span>
              <span className="text-[11px] text-white/65">Live</span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-2">
              <span className="text-3xl font-light text-white font-mono tabular-nums">
                {formatCurrency(totalCreditsIssued)}
              </span>
              <span className="text-[11px] font-bold text-[#FDE047]">↑ 2.4%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/15 mt-3 overflow-hidden flex">
              <div className="h-full bg-white" style={{ width: "62%" }} />
              <div className="h-full bg-amber-300" style={{ width: "26%" }} />
              <div className="h-full bg-amber-500/60" style={{ width: "12%" }} />
            </div>
          </div>

          <div className="space-y-3 mt-5">
            {[
              { name: "Trade-Ins", sub: `${state.exchanges.length} req`, val: state.exchanges.length, pct: "+3.1%", spark: [4, 6, 5, 8, 9, 12] },
              { name: "Waitlist", sub: `${state.cityWaitlist.length} votes`, val: state.cityWaitlist.length, pct: "+6.4%", spark: [2, 3, 5, 4, 7, 10] },
              { name: "Reviews", sub: `${state.reviews.length} ugc`, val: state.reviews.length, pct: "+1.8%", spark: [5, 7, 6, 8, 10, 9] },
            ].map((row) => (
              <div key={row.name} className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <p className="text-white font-semibold">{row.name}</p>
                  <p className="text-[10px] text-white/60">{row.sub}</p>
                </div>
                <InlineMiniSparkline values={row.spark} />
                <div className="text-right font-mono shrink-0">
                  <p className="text-white font-semibold">{row.val}</p>
                  <p className="text-[10px] text-[#FDE047]">{row.pct}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div
          onClick={() => onSelectTab("inventory")}
          className="lg:col-span-3 rounded-[26px] p-6 card-mint-gradient border border-white/10 flex flex-col justify-between cursor-pointer"
        >
          <div>
            <span className="text-sm font-semibold text-white">Catalog Value</span>
            <p className="text-3xl font-light text-white font-mono mt-2 tabular-nums">
              {formatCurrency(totalStockValue)}
            </p>
            <p className="text-xs font-bold text-[#A7F3D0] mt-1 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" /> {state.products.length} active SKUs
            </p>
          </div>
          <div className="flex items-end gap-3 mt-6">
            <div className="h-24 w-10 rounded-full bg-black/25 border border-white/15 overflow-hidden flex items-end p-1">
              <div className="w-full h-[68%] rounded-full bg-white" />
            </div>
            <div className="text-[11px] text-white/80 space-y-1">
              <p className="font-mono font-bold text-white">
                {state.products.reduce((a, p) => a + Number(p.stock || 0), 0).toLocaleString()}
              </p>
              <p>Total units ready</p>
            </div>
          </div>
        </div>
      </div>

      {/* ── ROW 5 (Images 2 & 5 Bottom): Vibrant Category Bento Tiles + Polar Radar Seasonality ── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Sales by Category Bento Grid + City/Corridor Table */}
        <div className="xl:col-span-7 rounded-[26px] p-6 bg-[#131316] border border-white/[0.08] flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h3 className="text-base font-bold text-white font-['Manrope']">Sales by category</h3>
              <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-slate-400">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[#8B3DFF]" /> Catalog</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[#5CFF5C]" /> Apparel</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[#FFBB00]" /> Growth</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[#FF4500]" /> Ops</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-5">
              <div>
                <p className="text-[10.5px] text-slate-400">• Weekly</p>
                <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-0.5 tabular-nums">
                  {formatCurrency(totalRevenue * 0.25)}
                </p>
                <p className="text-[10px] text-[#4ADE80] font-semibold">↑ 19.6%</p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-400">• Monthly</p>
                <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-0.5 tabular-nums">
                  {formatCurrency(totalRevenue)}
                </p>
                <p className="text-[10px] text-[#4ADE80] font-semibold">↑ 1.9%</p>
              </div>
              <div>
                <p className="text-[10.5px] text-slate-400">• Annual Run</p>
                <p className="text-xl sm:text-2xl font-bold text-white font-mono mt-0.5 tabular-nums">
                  {formatCurrency(totalRevenue * 12)}
                </p>
                <p className="text-[10px] text-[#4ADE80] font-semibold">↑ 22%</p>
              </div>
            </div>

            {/* Vibrant Color-Blocked Bento Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {categoryTiles.slice(0, 5).map((tile) => (
                <div
                  key={tile.id}
                  onClick={() => onSelectTab("products")}
                  className="rounded-[18px] p-3.5 min-h-[126px] flex flex-col justify-between cursor-pointer transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: tile.palette.bg,
                    color: tile.palette.text,
                  }}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-black/25 flex items-center justify-center text-[10px] font-bold">
                      +
                    </span>
                    <span className="text-[9.5px] font-extrabold uppercase tracking-wider truncate">
                      {tile.name}
                    </span>
                  </div>
                  <div className="flex items-end justify-between gap-1 mt-4">
                    <span className="text-2xl font-extrabold font-mono leading-none tabular-nums">
                      {tile.count}
                    </span>
                    <span
                      className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-bold"
                      style={{
                        backgroundColor: tile.palette.pillBg,
                        color: tile.palette.pillText,
                      }}
                    >
                      {tile.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* City / Corridor Table (Image 2 Bottom Left) */}
          <div className="mt-6 pt-4 border-t border-white/[0.07] overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10.5px] text-slate-500 border-b border-white/[0.06]">
                  <th className="text-left pb-2 font-medium">Corridor / City</th>
                  <th className="text-right pb-2 font-medium">Active PINs</th>
                  <th className="text-right pb-2 font-medium">Waitlist Votes</th>
                  <th className="text-right pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {corridorRows.map((row) => (
                  <tr
                    key={row.city}
                    onClick={() => onSelectTab("serviceability")}
                    className="hover:bg-white/[0.03] cursor-pointer"
                  >
                    <td className="py-2.5 text-slate-200 font-medium flex items-center gap-2">
                      <MapPin className="w-3 h-3 text-[#5CFF5C]" />
                      {row.city}
                    </td>
                    <td className="py-2.5 text-right font-mono text-white">{row.pins}</td>
                    <td className="py-2.5 text-right font-mono text-[#FFBB00]">{row.waitlist}</td>
                    <td className="py-2.5 text-right">
                      <span className="text-[10px] font-bold text-[#4ADE80]">
                        {row.pins > 0 ? "LIVE" : "WAITLIST"}
                      </span>
                    </td>
                  </tr>
                ))}
                {corridorRows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-500">
                      Add corridors or wait for customer waitlist votes to populate.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Seasonality Polar Radar Chart (Images 2 & 5 Right) */}
        <div className="xl:col-span-5 rounded-[26px] p-6 bg-[#131316] border border-white/[0.08] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-white font-['Manrope']">Seasonality</h3>
            <div className="flex items-center p-0.5 rounded-full bg-white/[0.06] border border-white/[0.08]">
              {(["2026", "2025"] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSeasonYear(yr)}
                  className={`px-3 py-1 rounded-full text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                    seasonYear === yr ? "bg-white text-[#0B0B0D]" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <SeasonalityRadarChart values={radarValues} />

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.07]">
            <div>
              <p className="text-[10.5px] text-slate-400">Monthly avg</p>
              <p className="text-2xl font-bold text-white font-mono mt-0.5 tabular-nums">
                {formatCurrency(totalRevenue / Math.max(new Date().getMonth() + 1, 1))}
              </p>
              <p className="text-[10px] text-[#4ADE80] font-semibold flex items-center gap-0.5">
                ↑ 19.6% <span className="text-slate-500 font-normal ml-1">{totalOrders} orders</span>
              </p>
            </div>
            <div>
              <p className="text-[10.5px] text-slate-400">Waitlist Demand</p>
              <p className="text-2xl font-bold text-white font-mono mt-0.5 tabular-nums">
                {state.cityWaitlist.length}
              </p>
              <p className="text-[10px] text-[#4ADE80] font-semibold flex items-center gap-0.5">
                {activePins > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {activePins} active corridors
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
