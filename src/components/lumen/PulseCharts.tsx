import React from "react"

// ── 1. Dot-Matrix LED Numeral Display (Image 3 Hero) ─────────────────────────
const DOT_GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00100", "00100", "01000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "₹": ["11111", "00100", "11111", "00100", "01000", "00100", "00011"],
  "$": ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}

export function DotMatrixNumber({ value, className = "" }: { value: string; className?: string }) {
  const chars = value.split("")
  const dotSize = 4.2
  const gap = 2.0
  const charW = 5 * (dotSize + gap)
  const charGap = 7
  const totalW = chars.length * (charW + charGap)
  const totalH = 7 * (dotSize + gap)

  return (
    <svg
      viewBox={`0 0 ${Math.max(totalW, 1)} ${totalH}`}
      className={`h-10 sm:h-12 md:h-14 w-auto max-w-full ${className}`}
      aria-label={value}
      role="img"
    >
      {chars.map((ch, ci) => {
        const grid = DOT_GLYPHS[ch] || DOT_GLYPHS[" "]
        const xOffset = ci * (charW + charGap)
        return (
          <g key={`${ci}-${ch}`} transform={`translate(${xOffset}, 0)`}>
            {grid.map((row, ri) =>
              row.split("").map((cell, ki) =>
                cell === "1" ? (
                  <rect
                    key={`${ri}-${ki}`}
                    x={ki * (dotSize + gap)}
                    y={ri * (dotSize + gap)}
                    width={dotSize}
                    height={dotSize}
                    rx={dotSize / 2}
                    fill="#FFFFFF"
                    opacity={0.96}
                  />
                ) : null
              )
            )}
          </g>
        )
      })}
    </svg>
  )
}

// ── 2. Smooth Stream Area Wave Chart (Image 3 Hero) ──────────────────────────
export interface StreamPoint {
  label: string
  orders: number
  credits: number
  wallet: number
  totalLabel: string
}

export function StreamAreaChart({ points }: { points: StreamPoint[] }) {
  const safePoints = points.length >= 3
    ? points
    : [
        { label: "Jan", orders: 20, credits: 10, wallet: 12, totalLabel: "₹0" },
        { label: "May", orders: 32, credits: 14, wallet: 16, totalLabel: "₹0" },
        { label: "Oct", orders: 48, credits: 22, wallet: 24, totalLabel: "₹0" },
      ]

  const w = 680
  const h = 190
  const midY = 104
  const maxSum = Math.max(
    ...safePoints.map((p) => p.orders + p.credits + p.wallet),
    1
  )

  const stepX = w / (safePoints.length - 1)
  const buildSymmetricBand = (upperVals: number[], lowerVals: number[]) => {
    const topPts = upperVals.map((v, i) => [i * stepX, midY - (v / maxSum) * 66])
    const botPts = lowerVals.map((v, i) => [i * stepX, midY + (v / maxSum) * 66]).reverse()

    const smoothPath = (pts: number[][]) => {
      if (pts.length === 0) return ""
      let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
      for (let i = 1; i < pts.length; i++) {
        const prev = pts[i - 1]
        const cur = pts[i]
        const cx = (prev[0] + cur[0]) / 2
        d += ` C ${cx.toFixed(1)},${prev[1].toFixed(1)} ${cx.toFixed(1)},${cur[1].toFixed(1)} ${cur[0].toFixed(1)},${cur[1].toFixed(1)}`
      }
      return d
    }

    const revLine = botPts
      .slice(1)
      .reduce((acc, cur, idx) => {
        const prev = botPts[idx]
        const cx = (prev[0] + cur[0]) / 2
        return `${acc} C ${cx.toFixed(1)},${prev[1].toFixed(1)} ${cx.toFixed(1)},${cur[1].toFixed(1)} ${cur[0].toFixed(1)},${cur[1].toFixed(1)}`
      }, `L ${botPts[0][0].toFixed(1)},${botPts[0][1].toFixed(1)}`)

    return `${smoothPath(topPts)} ${revLine} Z`
  }

  const totalLayer = buildSymmetricBand(
    safePoints.map((p) => p.orders + p.credits + p.wallet),
    safePoints.map((p) => p.orders + p.credits + p.wallet)
  )
  const midLayer = buildSymmetricBand(
    safePoints.map((p) => p.orders + p.wallet),
    safePoints.map((p) => p.orders + p.wallet)
  )
  const coreLayer = buildSymmetricBand(
    safePoints.map((p) => p.wallet * 0.9 + p.orders * 0.2),
    safePoints.map((p) => p.wallet * 0.9 + p.orders * 0.2)
  )

  const markers = [0, Math.floor((safePoints.length - 1) / 2), safePoints.length - 1]

  return (
    <div className="relative w-full h-[180px] sm:h-[205px] mt-4">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
        <defs>
          <linearGradient id="streamOuter" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#FDBA74" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FCD34D" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="streamMid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#A5B4FC" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#BFDBFE" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="streamCore" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path d={totalLayer} fill="url(#streamOuter)" />
        <path d={midLayer} fill="url(#streamMid)" />
        <path d={coreLayer} fill="url(#streamCore)" />

        {/* Vertical callout stems */}
        {markers.map((idx) => {
          const x = idx * stepX
          return (
            <line
              key={idx}
              x1={x}
              y1={20}
              x2={x}
              y2={h - 22}
              stroke="rgba(255,255,255,0.42)"
              strokeWidth="1"
            />
          )
        })}
      </svg>

      {/* Floating top value pills + bottom month pills */}
      {markers.map((idx, mPos) => {
        const pt = safePoints[idx]
        const leftPct = (idx / (safePoints.length - 1)) * 100
        const alignClass = mPos === 0 ? "translate-x-0" : mPos === 2 ? "-translate-x-full" : "-translate-x-1/2"
        return (
          <React.Fragment key={idx}>
            <div
              className={`absolute top-1 ${alignClass} px-2.5 py-1 rounded-full bg-[#0C0C10]/90 text-white text-[10px] font-mono font-bold border border-white/15 shadow-lg`}
              style={{ left: `${leftPct}%` }}
            >
              {pt.totalLabel}
            </div>
            <div
              className={`absolute bottom-0 ${alignClass} px-2.5 py-0.5 rounded-full bg-[#0C0C10]/85 text-white/80 text-[10px] font-medium border border-white/10`}
              style={{ left: `${leftPct}%` }}
            >
              {pt.label}
            </div>
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ── 3. Semicircle Segmented Tick-Bar Radial Gauge (Image 3) ──────────────────
export function SegmentedArcGauge({
  percent,
  centerLabel,
  segments,
}: {
  percent: number
  centerLabel: string
  segments: { color: string; share: number }[]
}) {
  const totalTicks = 56
  const cx = 130
  const cy = 128
  const innerR = 76
  const outerR = 100

  let cursor = 0
  const tickColors: string[] = []
  segments.forEach((seg) => {
    const count = Math.round((Math.max(0, seg.share) / 100) * totalTicks)
    for (let i = 0; i < count && cursor < totalTicks; i++) {
      tickColors.push(seg.color)
      cursor++
    }
  })
  while (tickColors.length < totalTicks) {
    tickColors.push("rgba(255,255,255,0.14)")
  }

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg viewBox="0 0 260 150" className="w-full max-w-[270px] h-auto">
        {Array.from({ length: totalTicks }).map((_, i) => {
          const angleDeg = -180 + (i / (totalTicks - 1)) * 180
          const rad = (angleDeg * Math.PI) / 180
          const x1 = cx + innerR * Math.cos(rad)
          const y1 = cy + innerR * Math.sin(rad)
          const x2 = cx + outerR * Math.cos(rad)
          const y2 = cy + outerR * Math.sin(rad)
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={tickColors[i]}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )
        })}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="40"
          fontWeight="600"
          fontFamily="Manrope, Inter, sans-serif"
        >
          {Math.round(percent)}
          <tspan fontSize="18" fill="rgba(255,255,255,0.65)" dy="-14">
            %
          </tspan>
        </text>
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill="rgba(255,255,255,0.5)"
          fontSize="11"
          fontFamily="Inter, sans-serif"
        >
          {centerLabel}
        </text>
      </svg>
    </div>
  )
}

// ── 4. Emerald Area Sparkline (Image 5 Top-Left) ─────────────────────────────
export function EmeraldSparkArea({ values }: { values: number[] }) {
  const data = values.length >= 2 ? values : [10, 18, 16, 28, 30, 42, 40, 56, 65]
  const w = 240
  const h = 88
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = Math.max(max - min, 1)
  const stepX = w / (data.length - 1)

  const pts = data.map((v, i) => [i * stepX, h - 10 - ((v - min) / range) * (h - 22)])
  const linePath = pts.reduce((d, p, i) => {
    if (i === 0) return `M ${p[0].toFixed(1)},${p[1].toFixed(1)}`
    const prev = pts[i - 1]
    const cx = (prev[0] + p[0]) / 2
    return `${d} C ${cx.toFixed(1)},${prev[1].toFixed(1)} ${cx.toFixed(1)},${p[1].toFixed(1)} ${p[0].toFixed(1)},${p[1].toFixed(1)}`
  }, "")
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`
  const lastPt = pts[pts.length - 1]

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[84px] overflow-visible">
      <defs>
        <linearGradient id="emeraldSparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#emeraldSparkFill)" />
      <path d={linePath} fill="none" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="4.5" fill="#5CFF5C" />
      <circle cx={lastPt[0]} cy={lastPt[1]} r="9" fill="#5CFF5C" opacity="0.22" />
    </svg>
  )
}

// ── 5. Dual Opposing Neon Wave Chart (Image 5 Sessions) ──────────────────────
export function DualSessionWaveChart({
  upper,
  lower,
}: {
  upper: number[]
  lower: number[]
}) {
  const uData = upper.length >= 2 ? upper : [12, 18, 30, 52, 68, 44, 28, 22, 14]
  const lData = lower.length >= 2 ? lower : [8, 12, 22, 16, 12, 24, 52, 66, 30]

  const w = 360
  const h = 104
  const mid = h / 2
  const maxU = Math.max(...uData, 1)
  const maxL = Math.max(...lData, 1)
  const buildWave = (arr: number[], sign: number, maxVal: number, scale = 1) => {
    const step = w / (arr.length - 1)
    const pts = arr.map((v, i) => [i * step, mid + sign * (v / maxVal) * 40 * scale])
    return pts.reduce((d, p, i) => {
      if (i === 0) return `M ${p[0].toFixed(1)},${p[1].toFixed(1)}`
      const prev = pts[i - 1]
      const cx = (prev[0] + p[0]) / 2
      return `${d} C ${cx.toFixed(1)},${prev[1].toFixed(1)} ${cx.toFixed(1)},${p[1].toFixed(1)} ${p[0].toFixed(1)},${p[1].toFixed(1)}`
    }, "")
  }

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[98px] overflow-visible">
      <defs>
        <linearGradient id="waveTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="waveBot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="45%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <path d={buildWave(uData, -1, maxU, 0.72)} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
      <path d={buildWave(lData, 1, maxL, 0.68)} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1.2" />
      <path d={buildWave(uData, -1, maxU, 1)} fill="none" stroke="url(#waveTop)" strokeWidth="2.6" strokeLinecap="round" />
      <path d={buildWave(lData, 1, maxL, 1)} fill="none" stroke="url(#waveBot)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

// ── 6. Vertical Tick-Bar Meter (Image 4 Free Cash & Goals) ───────────────────
export function TickBarMeter({
  percent,
  ticks = 28,
  activeColor = "#D9F99D",
  height = 18,
}: {
  percent: number
  ticks?: number
  activeColor?: string
  height?: number
}) {
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * ticks)
  return (
    <div className="flex items-end gap-[3px] w-full" style={{ height }}>
      {Array.from({ length: ticks }).map((_, i) => (
        <span
          key={i}
          className="flex-1 rounded-full transition-colors"
          style={{
            height: i < filled ? "100%" : "68%",
            backgroundColor: i < filled ? activeColor : "rgba(255,255,255,0.14)",
          }}
        />
      ))}
    </div>
  )
}

// ── 7. Cash Flow Dual Symmetric Spline (Image 4 Pink-Magenta Card) ───────────
export function CashFlowDualSpline({
  inflow,
  outflow,
}: {
  inflow: number[]
  outflow: number[]
}) {
  const inArr = inflow.length >= 2 ? inflow : [22, 34, 52, 68, 54, 38]
  const outArr = outflow.length >= 2 ? outflow : [14, 24, 38, 44, 34, 22]
  const w = 360
  const h = 135
  const mid = h / 2
  const max = Math.max(...inArr, ...outArr, 1)

  const pathFor = (arr: number[], sign: number, scale = 1) => {
    const step = w / (arr.length - 1)
    const pts = arr.map((v, i) => [i * step, mid + sign * (v / max) * 52 * scale])
    return pts.reduce((d, p, i) => {
      if (i === 0) return `M ${p[0].toFixed(1)},${p[1].toFixed(1)}`
      const prev = pts[i - 1]
      const cx = (prev[0] + p[0]) / 2
      return `${d} C ${cx.toFixed(1)},${prev[1].toFixed(1)} ${cx.toFixed(1)},${p[1].toFixed(1)} ${p[0].toFixed(1)},${p[1].toFixed(1)}`
    }, "")
  }

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[132px] overflow-visible">
      <line x1="0" y1={mid} x2={w} y2={mid} stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
      <path d={pathFor(inArr, -1, 0.55)} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
      <path d={pathFor(inArr, -1, 0.8)} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
      <path d={pathFor(inArr, -1, 1)} fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <path d={pathFor(outArr, 1, 0.6)} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
      <path d={pathFor(outArr, 1, 0.85)} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
      <path d={pathFor(outArr, 1, 1)} fill="none" stroke="#FDE8EF" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

// ── 8. Inline Mini Sparkline (Image 4 Bronze Card Rows) ──────────────────────
export function InlineMiniSparkline({ values, color = "#FDE047" }: { values: number[]; color?: string }) {
  const arr = values.length >= 2 ? values : [4, 7, 5, 9, 8, 12]
  const w = 68
  const h = 22
  const max = Math.max(...arr, 1)
  const min = Math.min(...arr, 0)
  const range = Math.max(max - min, 1)
  const step = w / (arr.length - 1)
  const pts = arr.map((v, i) => [i * step, h - 3 - ((v - min) / range) * (h - 6)])
  const path = pts.reduce((d, p, i) => (i === 0 ? `M ${p[0]},${p[1]}` : `${d} L ${p[0]},${p[1]}`), "")
  const last = pts[pts.length - 1]
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-[68px] h-[22px] overflow-visible shrink-0">
      <path d={path} fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="2.8" fill={color} />
    </svg>
  )
}

// ── 9. Seasonality Polar Radar Spline Chart (Images 2 & 5) ───────────────────
export function SeasonalityRadarChart({
  values,
  labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
}: {
  values: number[]
  labels?: string[]
}) {
  const n = 12
  const data = Array.from({ length: n }).map((_, i) => Math.max(0.22, Math.min(1, values[i] ?? 0.55)))
  const cx = 150
  const cy = 150
  const maxR = 104

  const pts = data.map((val, i) => {
    const angle = (-90 + (i / n) * 360) * (Math.PI / 180)
    const r = val * maxR
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)]
  })

  // Smooth closed Catmull-Rom -> cubic bezier loop
  const closedPath = (() => {
    let d = ""
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n]
      const p1 = pts[i]
      const p2 = pts[(i + 1) % n]
      const p3 = pts[(i + 2) % n]
      const cp1x = p1[0] + (p2[0] - p0[0]) / 6
      const cp1y = p1[1] + (p2[1] - p0[1]) / 6
      const cp2x = p2[0] - (p3[0] - p1[0]) / 6
      const cp2y = p2[1] - (p3[1] - p1[1]) / 6
      if (i === 0) d += `M ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`
      d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
    }
    return `${d} Z`
  })()

  return (
    <svg viewBox="0 0 300 300" className="w-full max-w-[300px] h-auto mx-auto">
      <defs>
        <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.02" />
        </radialGradient>
      </defs>

      {/* Concentric rings */}
      {[0.25, 0.5, 0.75, 1.0].map((r) => (
        <circle
          key={r}
          cx={cx}
          cy={cy}
          r={maxR * r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="1"
        />
      ))}

      {/* Spokes + month labels */}
      {labels.map((label, i) => {
        const angle = (-90 + (i / n) * 360) * (Math.PI / 180)
        const x2 = cx + maxR * Math.cos(angle)
        const y2 = cy + maxR * Math.sin(angle)
        const lx = cx + (maxR + 22) * Math.cos(angle)
        const ly = cy + (maxR + 22) * Math.sin(angle)
        return (
          <g key={label}>
            <line
              x1={cx}
              y1={cy}
              x2={x2}
              y2={y2}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <text
              x={lx}
              y={ly + 3.5}
              textAnchor="middle"
              fill="rgba(255,255,255,0.5)"
              fontSize="10"
              fontFamily="Inter, sans-serif"
            >
              {label}
            </text>
          </g>
        )
      })}

      {/* Glowing emerald spline loop */}
      <path d={closedPath} fill="url(#radarGlow)" stroke="#4ADE80" strokeWidth="2.4" />

      {/* Center geometric emblem */}
      <circle cx={cx} cy={cy} r="14" fill="#131316" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
      <polygon
        points={`${cx},${cy - 7} ${cx + 6},${cy - 3} ${cx + 6},${cy + 3} ${cx},${cy + 7} ${cx - 6},${cy + 3} ${cx - 6},${cy - 3}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />
    </svg>
  )
}
