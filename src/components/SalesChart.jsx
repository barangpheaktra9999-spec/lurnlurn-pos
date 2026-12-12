import { formatUsd } from '../utils/money'
import { dailyTotals } from '../utils/stats'

// SVG bar chart: sales per day (7 or 30 days). Today's bar is gold.
export default function SalesChart({ sales, days: n = 7 }) {
  const days = dailyTotals(sales, n)
  const max = Math.max(...days.map((d) => d.cents), 1)
  const H = 96
  const slot = 280 / n
  const barW = slot * 0.72
  return (
    <svg className="chart" viewBox="0 0 280 140" role="img" aria-label="chart">
      <defs>
        <linearGradient id="barg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--bar-a)" /><stop offset="1" stopColor="var(--bar-b)" />
        </linearGradient>
      </defs>
      {[0.5, 1].map((f) => <line key={f} x1="0" x2="280" y1={14 + H - H * f} y2={14 + H - H * f} stroke="var(--line)" strokeDasharray="3 4" />)}
      {days.map((d, i) => {
        const h = Math.max(Math.round((d.cents / max) * H), 3)
        const x = i * slot + (slot - barW) / 2
        const today = i === days.length - 1
        const showLabel = n <= 7 || i % 5 === (n - 1) % 5
        return (
          <g key={d.start}>
            <rect x={x} y={14 + H - h} width={barW} height={h} rx={Math.min(8, barW / 2.5)} fill={today ? 'var(--accent)' : 'url(#barg)'} opacity={d.cents ? 1 : 0.28} />
            {d.cents > 0 && n <= 7 && <text x={x + barW / 2} y={14 + H - h - 5} textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--ink)">{formatUsd(d.cents).replace('.00', '')}</text>}
            {showLabel && <text x={x + barW / 2} y="134" textAnchor="middle" fontSize="10" fill="var(--muted)">{d.date.getDate()}/{d.date.getMonth() + 1}</text>}
          </g>
        )
      })}
    </svg>
  )
}
