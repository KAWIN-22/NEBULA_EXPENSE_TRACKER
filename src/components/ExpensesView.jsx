import { useState, useMemo } from 'react'
import { getCategoryMeta, formatCurrency, formatDate, CATEGORY_META } from '../lib/utils'
import toast from 'react-hot-toast'

export default function ExpensesView({ expenses, loading, onDelete, onUpdate }) {
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [sortBy, setSortBy] = useState('date_desc')
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({})

  const filtered = useMemo(() => {
    let list = [...expenses]
    if (search) list = list.filter(e =>
      (e.description || '').toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase())
    )
    if (catFilter) list = list.filter(e => e.category === catFilter)
    if (sortBy === 'date_desc') list.sort((a, b) => new Date(b.date) - new Date(a.date))
    if (sortBy === 'date_asc')  list.sort((a, b) => new Date(a.date) - new Date(b.date))
    if (sortBy === 'amount_desc') list.sort((a, b) => b.amount - a.amount)
    if (sortBy === 'amount_asc')  list.sort((a, b) => a.amount - b.amount)
    return list
  }, [expenses, search, catFilter, sortBy])

  const total = useMemo(() => filtered.reduce((s, e) => s + Number(e.amount), 0), [filtered])

  const startEdit = (e) => {
    setEditingId(e.id)
    setEditForm({ amount: e.amount, category: e.category, description: e.description || '', date: e.date, payment_method: e.payment_method || '' })
  }

  const saveEdit = async () => {
    const { error } = await onUpdate(editingId, {
      amount: Number(editForm.amount),
      category: editForm.category,
      description: editForm.description,
      date: editForm.date,
      payment_method: editForm.payment_method || null,
    })
    if (error) toast.error('Update failed')
    else { toast.success('Expense updated!'); setEditingId(null) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return
    const { error } = await onDelete(id)
    if (error) toast.error('Delete failed')
    else toast.success('Expense deleted')
  }

  return (
    <div className="expenses-view">
      <div className="view-header">
        <div>
          <div className="view-title">📋 All Expenses</div>
          <div className="view-subtitle">{filtered.length} entries · Total: {formatCurrency(total)}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="expenses-toolbar">
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input id="expense-search" className="search-input" placeholder="Search expenses…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select id="cat-filter" className="filter-select" value={catFilter} onChange={e => setCatFilter(e.target.value)}>
          <option value="">All Categories</option>
          {Object.keys(CATEGORY_META).map(c => <option key={c} value={c}>{CATEGORY_META[c].icon} {c}</option>)}
        </select>
        <select id="sort-select" className="filter-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
          <option value="amount_desc">Highest Amount</option>
          <option value="amount_asc">Lowest Amount</option>
        </select>
      </div>

      {/* Table */}
      <div className="expenses-table-wrap">
        {loading ? (
          <div className="loading-row"><div className="spinner" /> Loading expenses…</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🧾</div>
            <div className="empty-state-text">{expenses.length === 0 ? 'No expenses yet. Use Atlas AI chat to add some!' : 'No results match your filters.'}</div>
          </div>
        ) : (
          <table className="expenses-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th>Date</th>
                <th>Payment</th>
                <th>Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(e => {
                const meta = getCategoryMeta(e.category)
                const isEditing = editingId === e.id
                return (
                  <tr key={e.id}>
                    {isEditing ? (
                      <>
                        <td>
                          <select className="filter-select" style={{ padding: '4px 8px', fontSize: 12 }} value={editForm.category} onChange={ev => setEditForm(f => ({ ...f, category: ev.target.value }))}>
                            {Object.keys(CATEGORY_META).map(c => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </td>
                        <td><input style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', color: '#f1f5f9', fontSize: 13, width: '100%' }} value={editForm.description} onChange={ev => setEditForm(f => ({ ...f, description: ev.target.value }))} /></td>
                        <td><input type="date" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', color: '#f1f5f9', fontSize: 13 }} value={editForm.date} onChange={ev => setEditForm(f => ({ ...f, date: ev.target.value }))} /></td>
                        <td><input style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', color: '#f1f5f9', fontSize: 13, width: 90 }} value={editForm.payment_method} onChange={ev => setEditForm(f => ({ ...f, payment_method: ev.target.value }))} placeholder="UPI, Cash…" /></td>
                        <td><input type="number" style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 6, padding: '4px 8px', color: '#fbbf24', fontSize: 13, width: 80 }} value={editForm.amount} onChange={ev => setEditForm(f => ({ ...f, amount: ev.target.value }))} /></td>
                        <td>
                          <div className="action-cell" style={{ opacity: 1 }}>
                            <button id={`save-${e.id}`} className="btn btn-sm btn-primary" onClick={saveEdit}>Save</button>
                            <button id={`cancel-${e.id}`} className="btn btn-sm btn-ghost" onClick={() => setEditingId(null)}>Cancel</button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <div className="cat-pill" style={{ background: meta.bg, border: `1px solid ${meta.border}`, color: meta.color }}>
                            {meta.icon} {e.category}
                          </div>
                        </td>
                        <td><div className="desc-cell">{e.description || '—'}</div></td>
                        <td><div className="date-cell">{formatDate(e.date)}</div></td>
                        <td><div style={{ fontSize: 12, color: '#475569' }}>{e.payment_method || '—'}</div></td>
                        <td><div className="amount-cell" style={{ color: '#fbbf24' }}>{formatCurrency(e.amount)}</div></td>
                        <td>
                          <div className="action-cell">
                            <button id={`edit-${e.id}`} className="btn btn-icon btn-ghost btn-sm" title="Edit" onClick={() => startEdit(e)}>✏️</button>
                            <button id={`del-${e.id}`} className="btn btn-icon btn-danger btn-sm" title="Delete" onClick={() => handleDelete(e.id)}>🗑️</button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
