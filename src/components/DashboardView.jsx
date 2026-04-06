import { useMemo } from 'react'
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler } from 'chart.js'
import { Doughnut, Line } from 'react-chartjs-2'
import { getCategoryMeta, formatCurrency, formatDate } from '../lib/utils'
import { CATEGORY_META } from '../lib/utils'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler)

const CHART_DEFAULTS = {
  plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1a2035', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, titleColor: '#f1f5f9', bodyColor: '#94a3b8', padding: 12, cornerRadius: 10 } }
}

function StatCard({ icon, label, value, sub, color, delay = 0 }) {
  return (
    <div className="card stat-card" style={{ '--card-color': color, animationDelay: `${delay}ms` }}>
      <div className="stat-card-icon">{icon}</div>
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value">{value}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  )
}

export default function DashboardView({ expenses }) {
  const now = new Date()
  const thisMonth = now.toISOString().substring(0, 7)

  const monthExpenses = useMemo(
    () => expenses.filter(e => e.date?.startsWith(thisMonth)),
    [expenses, thisMonth]
  )

  const monthTotal = useMemo(
    () => monthExpenses.reduce((s, e) => s + Number(e.amount), 0),
    [monthExpenses]
  )

  const topCategory = useMemo(() => {
    const map = {}
    monthExpenses.forEach(e => { map[e.category] = (map[e.category] || 0) + Number(e.amount) })
    return Object.entries(map).sort((a, b) => b[1] - a[1])[0]
  }, [monthExpenses])

  const avgDaily = useMemo(() => {
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    return monthTotal / daysInMonth
  }, [monthTotal, now])

  // Donut: category breakdown
  const doughnutData = useMemo(() => {
    const map = {}
    monthExpenses.forEach(e => { map[e.category] = (map[e.category] || 0) + Number(e.amount) })
    const cats = Object.keys(map)
    return {
      labels: cats,
      datasets: [{
        data: cats.map(c => map[c]),
        backgroundColor: cats.map(c => getCategoryMeta(c).bg.replace('0.15', '0.7')),
        borderColor: cats.map(c => getCategoryMeta(c).color),
        borderWidth: 2,
        hoverOffset: 8,
      }]
    }
  }, [monthExpenses])

  // Line: last 14 days
  const lineData = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - (13 - i))
      return d.toISOString().split('T')[0]
    })
    const map = {}
    expenses.forEach(e => { map[e.date] = (map[e.date] || 0) + Number(e.amount) })
    return {
      labels: days.map(d => { const dt = new Date(d + 'T00:00:00'); return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) }),
      datasets: [{
        data: days.map(d => map[d] || 0),
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139,92,246,0.08)',
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#a78bfa',
        pointRadius: 4,
        pointHoverRadius: 6,
      }]
    }
  }, [expenses])

  const lineOptions = {
    ...CHART_DEFAULTS,
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#475569', font: { size: 11 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#475569', font: { size: 11 }, callback: v => `₹${v}` } }
    }
  }

  const recent = expenses.slice(0, 6)

  return (
    <div className="dashboard-view">
      {/* Stats row */}
      <div className="stats-grid">
        <StatCard icon="💸" label="This Month" value={formatCurrency(monthTotal)} sub={`${monthExpenses.length} transactions`} color="#8b5cf6" delay={0} />
        <StatCard icon="📅" label="Avg / Day" value={formatCurrency(avgDaily)} sub="based on 30 days" color="#06b6d4" delay={60} />
        <StatCard icon="🏆" label="Top Category" value={topCategory?.[0] ?? '—'} sub={topCategory ? formatCurrency(topCategory[1]) : 'No data'} color="#f59e0b" delay={120} />
        <StatCard icon="📦" label="Total Entries" value={expenses.length} sub="all time" color="#10b981" delay={180} />
      </div>

      {/* Charts */}
      <div className="charts-row">
        <div className="card chart-card">
          <div className="chart-title">🎯 Category Breakdown <span>this month</span></div>
          {monthExpenses.length > 0 ? (
            <>
              <div className="chart-wrap">
                <Doughnut data={doughnutData} options={{ ...CHART_DEFAULTS, cutout: '68%', plugins: { ...CHART_DEFAULTS.plugins, legend: { display: false } } }} />
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 14 }}>
                {doughnutData.labels.map((cat, i) => {
                  const meta = getCategoryMeta(cat)
                  return (
                    <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color, display: 'inline-block' }} />
                      <span style={{ color: '#94a3b8' }}>{meta.icon} {cat}</span>
                    </div>
                  )
                })}
              </div>
            </>
          ) : <div className="empty-state"><div className="empty-state-icon">📊</div><div className="empty-state-text">No data for this month</div></div>}
        </div>

        <div className="card chart-card">
          <div className="chart-title">📈 Spending Trend <span>last 14 days</span></div>
          <div className="chart-wrap" style={{ display: 'block', height: 220 }}>
            <Line data={lineData} options={lineOptions} />
          </div>
        </div>
      </div>

      {/* Recent transactions */}
      <div className="card recent-card">
        <div className="recent-title">🕐 Recent Transactions</div>
        {recent.length === 0
          ? <div className="empty-state"><div className="empty-state-icon">🧾</div><div className="empty-state-text">No expenses yet. Chat with Atlas to add one!</div></div>
          : recent.map(e => {
              const meta = getCategoryMeta(e.category)
              return (
                <div className="expense-row" key={e.id}>
                  <div className="expense-icon" style={{ background: meta.bg }}>{meta.icon}</div>
                  <div className="expense-info">
                    <div className="expense-desc">{e.description || e.category}</div>
                    <div className="expense-meta">{formatDate(e.date)} · {e.category}{e.payment_method ? ` · ${e.payment_method}` : ''}</div>
                  </div>
                  <div className="expense-amount">{formatCurrency(e.amount)}</div>
                </div>
              )
            })}
      </div>
    </div>
  )
}
