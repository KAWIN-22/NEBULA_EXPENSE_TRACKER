import { formatCurrency } from '../lib/utils'

const NAV = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'chat',      icon: '✨', label: 'Atlas AI'  },
  { id: 'expenses',  icon: '📋', label: 'Expenses'  },
]

export default function Sidebar({ view, setView, expenses }) {
  const now = new Date()
  const monthTotal = expenses
    .filter(e => e.date?.startsWith(now.toISOString().substring(0, 7)))
    .reduce((sum, e) => sum + Number(e.amount), 0)

  const today = expenses
    .filter(e => e.date === now.toISOString().split('T')[0])
    .reduce((sum, e) => sum + Number(e.amount), 0)

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">🌌</div>
        <div className="logo-text">
          <h1>NEBULA</h1>
          <p>Finance AI</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="nav-section">
        <div className="nav-label">Menu</div>
        {NAV.map(n => (
          <div
            key={n.id}
            className={`nav-item ${view === n.id ? 'active' : ''}`}
            onClick={() => setView(n.id)}
            id={`nav-${n.id}`}
          >
            <span className="nav-icon">{n.icon}</span>
            {n.label}
            {n.id === 'chat' && <span className="nav-badge">AI</span>}
          </div>
        ))}
      </div>

      {/* Footer stats */}
      <div className="sidebar-footer">
        <div className="monthly-card">
          <div className="monthly-label">This Month</div>
          <div className="monthly-amount">{formatCurrency(monthTotal)}</div>
          <div className="monthly-sub">
            Today: {formatCurrency(today)} · {expenses.filter(e => e.date?.startsWith(now.toISOString().substring(0, 7))).length} transactions
          </div>
        </div>
      </div>
    </aside>
  )
}
