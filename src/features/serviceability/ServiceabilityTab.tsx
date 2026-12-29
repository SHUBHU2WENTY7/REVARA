import { MapPin, Plus, Trash2, Users, Sparkles, Scale } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataTable, type ColumnDef } from "@/components/ui/table-with-dialog"
import { useDashboardData } from "@/hooks/useDashboardData"
import type { ServiceablePincode, CityWaitlistEntry } from "@/types"
import { updatePincodeInSupabase, deletePincodeInSupabase } from "@/lib/supabase"
import { formatDateTime } from "@/lib/utils"
import { toast } from "sonner"

export interface ServiceabilityTabProps {
  onOpenPincodeModal: () => void
}

export function ServiceabilityTab({ onOpenPincodeModal }: ServiceabilityTabProps) {
  const { state, refreshData } = useDashboardData()

  const activeCount = state.serviceability.filter((p) => p.status === "active").length
  const comingSoonCount = state.serviceability.filter((p) => p.status === "coming_soon").length
  const totalEstKg = state.cityWaitlist.reduce(
    (acc, w) => acc + Number(w.estimated_weight_kg || 0),
    0
  )

  const handleToggle = async (pin: ServiceablePincode) => {
    try {
      const nextStatus = pin.status === "active" ? "not_supported" : "active"
      const res = await updatePincodeInSupabase(
        pin.pincode,
        nextStatus,
        nextStatus === "active"
      )
      if (res.error) throw res.error
      toast.success(
        `PIN ${pin.pincode} is now ${nextStatus === "active" ? "ACTIVE" : "DISABLED"} — synced live to the app!`
      )
      await refreshData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update corridor status.")
    }
  }

  const handleDelete = async (pin: ServiceablePincode) => {
    if (!confirm(`Are you sure you want to remove corridor ${pin.pincode}?`)) return
    try {
      const res = await deletePincodeInSupabase(pin.pincode)
      if (res.error) throw res.error
      toast.success(`Removed PIN corridor ${pin.pincode} — app updated live!`)
      await refreshData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove PIN corridor.")
    }
  }

  const pinColumns: ColumnDef<ServiceablePincode>[] = [
    {
      key: "pincode",
      header: "PIN Code",
      sortable: true,
      accessor: (p) => p.pincode,
      render: (p) => (
        <span className="font-mono font-bold text-white tracking-wider text-xs">
          {p.pincode}
        </span>
      ),
    },
    {
      key: "city_name",
      header: "Hub / Area Name",
      sortable: true,
      accessor: (p) => p.city_name,
      render: (p) => <span className="text-white font-medium">{p.city_name}</span>,
    },
    {
      key: "state",
      header: "State",
      sortable: true,
      accessor: (p) => p.state,
    },
    {
      key: "status",
      header: "Route Status",
      sortable: true,
      accessor: (p) => p.status,
      render: (p) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
            p.status === "active"
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : p.status === "coming_soon"
                ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                : "bg-rose-500/15 text-rose-400 border-rose-500/30"
          }`}
        >
          {p.status.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => handleToggle(p)}
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border transition-colors cursor-pointer ${
              p.status === "active"
                ? "bg-rose-500/10 text-rose-300 border-rose-500/25 hover:bg-rose-500/20"
                : "bg-emerald-500/10 text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20"
            }`}
          >
            {p.status === "active" ? "Deactivate" : "Activate"}
          </button>
          <button
            onClick={() => handleDelete(p)}
            className="p-1.5 rounded-full text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            title="Delete Corridor"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  const waitlistColumns: ColumnDef<CityWaitlistEntry>[] = [
    {
      key: "pincode",
      header: "Requested PIN",
      sortable: true,
      accessor: (w) => w.pincode,
      render: (w) => (
        <span className="font-mono font-bold text-[#FFBB00] text-xs">
          {w.pincode}
        </span>
      ),
    },
    {
      key: "name",
      header: "Collector Name",
      sortable: true,
      accessor: (w) => w.name || w.collector_name || "Prospective Member",
      render: (w) => (
        <span className="text-white font-medium text-xs">
          {w.name || w.collector_name || "Prospective Member"}
        </span>
      ),
    },
    {
      key: "city",
      header: "City / Area",
      sortable: true,
      accessor: (w) => w.city || "Expansion Area",
      render: (w) => (
        <span className="text-slate-300 text-xs">{w.city || "Expansion Area"}</span>
      ),
    },
    {
      key: "phone",
      header: "Phone / Contact",
      accessor: (w) => w.phone || "—",
      render: (w) => (
        <span className="font-mono text-slate-300 text-xs">{w.phone || "—"}</span>
      ),
    },
    {
      key: "estimated_items",
      header: "Est. Garments",
      sortable: true,
      accessor: (w) => Number(w.estimated_items ?? w.estimated_garments ?? 0),
      render: (w) => (
        <span className="font-mono text-emerald-400 font-bold text-xs">
          {w.estimated_items ?? w.estimated_garments ?? 1} units
        </span>
      ),
    },
    {
      key: "created_at",
      header: "Joined Waitlist",
      sortable: true,
      accessor: (w) => w.created_at,
      render: (w) => (
        <span className="text-[11px] font-mono text-slate-400">
          {formatDateTime(w.created_at)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-8">
      {/* Live KPI Tiles matching Obsidian Bento aesthetic */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[22px] p-5 bg-[#5CFF5C] text-[#0B0B0D]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Active Corridors</span>
            <MapPin className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{activeCount}</p>
          <p className="text-[11px] font-semibold mt-1 opacity-75">Live synced with app</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#8B3DFF] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Coming Soon</span>
            <Sparkles className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{comingSoonCount}</p>
          <p className="text-[11px] font-semibold mt-1 opacity-80">Planned expansion zones</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#FFBB00] text-[#0B0B0D]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Waitlist Votes</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{state.cityWaitlist.length}</p>
          <p className="text-[11px] font-semibold mt-1 opacity-75">Real-time customer demand</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#131316] border border-white/[0.09] text-white">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Est. Pickup Weight</span>
            <Scale className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{totalEstKg.toFixed(1)}<span className="text-base ml-1 text-slate-400">kg</span></p>
          <p className="text-[11px] text-emerald-400 font-semibold mt-1">Across all waitlisted PINs</p>
        </div>
      </div>

      {/* Table 1: Active Corridors */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight font-['Manrope']">
              Active Delivery & Trade-In Corridors
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Changes sync instantaneously to every customer's app via Supabase Realtime.
            </p>
          </div>

          <Button
            onClick={onOpenPincodeModal}
            className="h-9 rounded-full px-4 gap-1.5 text-xs font-bold bg-[#8B3DFF] hover:bg-[#7B2FEE] text-white shadow-lg shadow-purple-600/30"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Serviceable PIN</span>
          </Button>
        </div>

        <DataTable
          data={state.serviceability as (ServiceablePincode & Record<string, unknown>)[]}
          columns={pinColumns as ColumnDef<ServiceablePincode & Record<string, unknown>>[]}
          keyExtractor={(p) => p.pincode}
          searchPlaceholder="Search PIN code, hub name, or city..."
          exportFilename="revra-serviceable-pins"
        />
      </div>

      {/* Table 2: Customer Expansion Waitlist */}
      <div className="space-y-4 pt-4 border-t border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight font-['Manrope']">
              Customer Expansion Waitlist
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#FFBB00]/15 border border-[#FFBB00]/30 text-[#FFBB00] text-[10px] font-mono font-bold">
              {state.cityWaitlist.length} COLLECTORS LIVE
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Geographic demand signals pushed live when users join the waitlist in the mobile app.
          </p>
        </div>

        <DataTable
          data={state.cityWaitlist as (CityWaitlistEntry & Record<string, unknown>)[]}
          columns={waitlistColumns as ColumnDef<CityWaitlistEntry & Record<string, unknown>>[]}
          keyExtractor={(w) => w.id}
          searchPlaceholder="Search waitlist by PIN, name, city, or phone..."
          exportFilename="revra-expansion-waitlist"
        />
      </div>
    </div>
  )
}
