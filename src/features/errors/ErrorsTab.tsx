import { useState, useMemo } from "react"
import {
  Bug,
  CheckCircle2,
  Flag,
  Search,
  Trash2,
  AlertTriangle,
  X,
  RefreshCw,
  Smartphone,
  Mail,
  Terminal,
} from "lucide-react"
import { useDashboardData } from "@/hooks/useDashboardData"
import { resolveSystemErrorInSupabase, deleteSystemErrorInSupabase } from "@/lib/supabase"
import type { SystemError } from "@/types"
import { formatDateTime } from "@/lib/utils"
import { toast } from "sonner"

type FilterMode = "all" | "complaints" | "auto" | "open" | "resolved"

export function ErrorsTab() {
  const { state, refreshData, isSyncing } = useDashboardData()
  const [filter, setFilter] = useState<FilterMode>("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<SystemError | null>(null)

  const errors = state.systemErrors

  const isComplaint = (e: SystemError) =>
    e.source === "user_complaint" || Boolean(e.metadata?.is_complaint)

  const openCount = errors.filter((e) => !e.resolved).length
  const complaintCount = errors.filter((e) => isComplaint(e) && !e.resolved).length
  const autoCount = errors.filter((e) => !isComplaint(e) && !e.resolved).length
  const resolvedCount = errors.filter((e) => e.resolved).length

  const filtered = useMemo(() => {
    return errors.filter((e) => {
      if (filter === "complaints" && !isComplaint(e)) return false
      if (filter === "auto" && isComplaint(e)) return false
      if (filter === "open" && e.resolved) return false
      if (filter === "resolved" && !e.resolved) return false

      if (query.trim()) {
        const q = query.toLowerCase()
        const hay = [
          e.error_code,
          e.source,
          e.message,
          e.metadata?.user_message || "",
          e.metadata?.user_email || "",
          e.metadata?.user_name || "",
          e.platform || "",
        ]
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [errors, filter, query])

  const handleToggleResolve = async (err: SystemError) => {
    const next = !err.resolved
    const res = await resolveSystemErrorInSupabase(err.id, next)
    if (res.error) {
      toast.error(res.error.message)
      return
    }
    toast.success(next ? `Marked ${err.error_code} as resolved.` : `Reopened ${err.error_code}.`)
    await refreshData()
    if (selected?.id === err.id) {
      setSelected({ ...err, resolved: next })
    }
  }

  const handleDelete = async (err: SystemError) => {
    if (!confirm(`Delete error record ${err.error_code}?`)) return
    const res = await deleteSystemErrorInSupabase(err.id)
    if (res.error) {
      toast.error(res.error.message)
      return
    }
    toast.success(`Removed ${err.error_code}.`)
    if (selected?.id === err.id) setSelected(null)
    await refreshData()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] lg:text-[32px] font-bold tracking-tight text-white font-['Manrope']">
            App Errors & Complaints
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Silent technical logs + customer-submitted "Complain Error" reports arrive here in real time. Customers never see raw stack traces.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refreshData()}
          className="self-start sm:self-auto px-4 py-2 rounded-full bg-[#131316] border border-white/10 text-xs font-semibold text-white hover:bg-[#1E1E24] transition-colors flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin text-[#5CFF5C]" : ""}`} />
          <span>Sync Reports</span>
        </button>
      </div>

      {/* Bento KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[22px] p-5 bg-[#FF4500] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">User Complaints</span>
            <Flag className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{complaintCount}</p>
          <p className="text-[11px] mt-1 font-medium opacity-85">Awaiting team review</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#FFBB00] text-[#0B0B0D]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Auto Errors</span>
            <Bug className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{autoCount}</p>
          <p className="text-[11px] mt-1 font-semibold opacity-75">Hidden from customers</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#8B3DFF] text-white">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Total Open</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{openCount}</p>
          <p className="text-[11px] mt-1 font-medium opacity-85">Live active incidents</p>
        </div>

        <div className="rounded-[22px] p-5 bg-[#5CFF5C] text-[#0B0B0D]">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-extrabold uppercase tracking-wider">Resolved</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <p className="text-4xl font-extrabold font-mono mt-4 tabular-nums">{resolvedCount}</p>
          <p className="text-[11px] mt-1 font-semibold opacity-75">Closed & verified</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-full bg-[#131316] border border-white/[0.08]">
          {(
            [
              { id: "all", label: `All (${errors.length})` },
              { id: "complaints", label: `Complaints (${errors.filter(isComplaint).length})` },
              { id: "auto", label: `Auto Logs (${errors.filter((e) => !isComplaint(e)).length})` },
              { id: "open", label: `Open (${openCount})` },
              { id: "resolved", label: `Resolved (${resolvedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                filter === tab.id
                  ? "bg-white text-[#0B0B0D] shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ERR code, user, screen..."
            className="w-full pl-9 pr-4 py-2 rounded-full bg-[#131316] border border-white/[0.09] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#8B3DFF]"
          />
        </div>
      </div>

      {/* Incident List */}
      <div className="rounded-[22px] bg-[#131316] border border-white/[0.08] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center px-6">
            <div className="w-12 h-12 rounded-full bg-[#5CFF5C]/15 text-[#5CFF5C] flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-white">Zero matching incidents</p>
            <p className="text-xs text-slate-400 mt-1">
              Any app error or user complaint submitted through "Complain Error" will appear here instantaneously.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {filtered.map((err) => {
              const complaint = isComplaint(err)
              return (
                <div
                  key={err.id}
                  onClick={() => setSelected(err)}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        err.resolved
                          ? "bg-emerald-500/15 text-emerald-400"
                          : complaint
                            ? "bg-[#FF4500]/20 text-[#FF7A45]"
                            : "bg-[#FFBB00]/20 text-[#FFBB00]"
                      }`}
                    >
                      {err.resolved ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : complaint ? (
                        <Flag className="w-5 h-5" />
                      ) : (
                        <Bug className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">
                          {err.error_code}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                            complaint
                              ? "bg-[#FF4500]/20 text-[#FF8C66] border border-[#FF4500]/30"
                              : "bg-[#8B3DFF]/20 text-[#C4A8FF] border border-[#8B3DFF]/30"
                          }`}
                        >
                          {complaint ? "USER COMPLAINT" : err.source}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase ${
                            err.resolved
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          {err.resolved ? "RESOLVED" : "OPEN"}
                        </span>
                      </div>

                      <p className="text-xs text-slate-200 mt-1 line-clamp-2">
                        {complaint && err.metadata?.user_message
                          ? `“${err.metadata.user_message}”`
                          : err.message}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[10.5px] text-slate-400 font-mono">
                        <span>{formatDateTime(err.created_at)}</span>
                        {err.platform && <span>• {err.platform}</span>}
                        {err.metadata?.user_email && <span>• {err.metadata.user_email}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleToggleResolve(err)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        err.resolved
                          ? "bg-white/10 text-slate-200 hover:bg-white/20"
                          : "bg-[#5CFF5C] text-[#0B0B0D] hover:bg-[#4EE84E]"
                      }`}
                    >
                      {err.resolved ? "Reopen" : "Resolve"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(err)}
                      className="p-2 rounded-full text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete Error Log"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Incident Detail Drawer/Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl rounded-[26px] bg-[#131316] border border-white/12 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFBB00] text-[#0B0B0D] flex items-center justify-center">
                  {isComplaint(selected) ? <Flag className="w-5 h-5" /> : <Terminal className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-mono">{selected.error_code}</h3>
                  <p className="text-[11px] text-slate-400">
                    {isComplaint(selected) ? "Customer Error Complaint" : `Auto Telemetry • ${selected.source}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Customer Note */}
              {selected.metadata?.user_message && (
                <div className="p-4 rounded-2xl bg-[#FF4500]/12 border border-[#FF4500]/30">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF8C66] mb-1">
                    Customer Complaint Message
                  </p>
                  <p className="text-sm text-white leading-relaxed">
                    {selected.metadata.user_message}
                  </p>
                </div>
              )}

              {/* Context Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.07]">
                  <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase font-bold">
                    <Mail className="w-3 h-3" /> User
                  </div>
                  <p className="text-white font-medium mt-1 truncate">
                    {selected.metadata?.user_name || selected.metadata?.user_email || "Guest / Anonymous"}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.07]">
                  <div className="flex items-center gap-1.5 text-slate-400 text-[10px] uppercase font-bold">
                    <Smartphone className="w-3 h-3" /> Platform
                  </div>
                  <p className="text-white font-medium mt-1 uppercase">{selected.platform || "unknown"}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/[0.07]">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Screen / Source</div>
                  <p className="text-white font-mono mt-1 truncate">
                    {selected.metadata?.screen || selected.source}
                  </p>
                </div>
              </div>

              {/* Technical Error Detail (Admin Only) */}
              <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-white/[0.08]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFBB00] mb-2">
                  Technical Error Log (Admin Only)
                </p>
                <pre className="text-xs font-mono text-rose-300 whitespace-pre-wrap break-words leading-relaxed">
                  {selected.metadata?.technical_error || selected.message}
                </pre>
              </div>

              {/* Stack Trace */}
              {selected.stack_trace && (
                <div className="p-4 rounded-2xl bg-[#0B0B0D] border border-white/[0.08]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Stack Trace
                  </p>
                  <pre className="text-[11px] font-mono text-slate-400 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">
                    {selected.stack_trace}
                  </pre>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-white/[0.08] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleDelete(selected)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => handleToggleResolve(selected)}
                className={`px-5 py-2 rounded-full text-xs font-bold cursor-pointer ${
                  selected.resolved
                    ? "bg-white/10 text-white hover:bg-white/20"
                    : "bg-[#5CFF5C] text-[#0B0B0D] hover:bg-[#4EE84E]"
                }`}
              >
                {selected.resolved ? "Reopen Incident" : "Mark Resolved"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
