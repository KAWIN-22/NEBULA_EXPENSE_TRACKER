import { useState, useRef, useEffect } from 'react'
import { processExpenseQuery } from '../lib/groq'
import { getCategoryMeta, formatCurrency, formatDate, formatTime } from '../lib/utils'
import toast from 'react-hot-toast'

const QUICK_CHIPS = [
  { label: '📊 This month summary', text: 'Show me a summary of this month\'s expenses' },
  { label: '➕ Add expense', text: 'I spent 200 on lunch today' },
  { label: '📋 Recent expenses', text: 'Show my last 5 expenses' },
  { label: '💡 Insights', text: 'Give me spending insights this month' },
  { label: '🍽️ Food this month', text: 'Show all food expenses this month' },
  { label: '🗑️ Delete last', text: 'Delete the last expense' },
]

function TypingIndicator() {
  return (
    <div className="chat-bubble-wrap">
      <div className="bubble-avatar ai">🤖</div>
      <div className="bubble-content">
        <div className="bubble ai" style={{ padding: '14px 18px' }}>
          <div className="typing-indicator">
            <div className="typing-dot" />
            <div className="typing-dot" />
            <div className="typing-dot" />
          </div>
        </div>
      </div>
    </div>
  )
}

function ExpenseCardList({ items }) {
  if (!items || items.length === 0) return null
  return (
    <div className="chat-expense-list">
      {items.map((e, i) => {
        const meta = getCategoryMeta(e.category)
        return (
          <div className="chat-expense-card" key={e.id || i}>
            <div className="chat-expense-card-icon">{meta.icon}</div>
            <div className="chat-expense-card-info">
              <div className="chat-expense-card-desc">{e.description || e.category}</div>
              <div className="chat-expense-card-meta">{formatDate(e.date)} · {e.category}</div>
            </div>
            <div className="chat-expense-card-amount">{formatCurrency(e.amount)}</div>
          </div>
        )
      })}
    </div>
  )
}

function InsightCard({ expenses }) {
  const map = {}
  expenses.forEach(e => { map[e.category] = (map[e.category] || 0) + Number(e.amount) })
  const sorted = Object.entries(map).sort((a, b) => b[1] - a[1])
  const total = sorted.reduce((s, [, v]) => s + v, 0)

  return (
    <div className="insight-card">
      {sorted.map(([cat, amt]) => {
        const meta = getCategoryMeta(cat)
        const pct = total > 0 ? ((amt / total) * 100).toFixed(0) : 0
        return (
          <div className="insight-row" key={cat}>
            <div className="insight-cat">
              <span>{meta.icon}</span>
              <span>{cat}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 80, height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: meta.color, borderRadius: 2 }} />
              </div>
              <span style={{ fontSize: 11, color: '#94a3b8', width: 30, textAlign: 'right' }}>{pct}%</span>
              <div className="insight-val">{formatCurrency(amt)}</div>
            </div>
          </div>
        )
      })}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
        <span style={{ color: '#94a3b8', fontWeight: 600 }}>Total</span>
        <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, color: '#fbbf24' }}>{formatCurrency(total)}</span>
      </div>
    </div>
  )
}

function Message({ msg, allExpenses }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`chat-bubble-wrap ${isUser ? 'user' : ''}`}>
      <div className={`bubble-avatar ${isUser ? 'user' : 'ai'}`}>{isUser ? '👤' : '🤖'}</div>
      <div className="bubble-content">
        {msg.action && (
          <div className={`action-badge ${msg.action}`}>
            {{ create: '✅ Created', read: '📖 Retrieved', update: '✏️ Updated', delete: '🗑️ Deleted', insight: '💡 Insight' }[msg.action] || msg.action}
          </div>
        )}
        <div className={`bubble ${isUser ? 'user' : 'ai'}`}>{msg.content}</div>
        {msg.expenses && msg.expenses.length > 0 && <ExpenseCardList items={msg.expenses} />}
        {msg.showInsight && allExpenses.length > 0 && <InsightCard expenses={allExpenses} />}
        <div className="bubble-time">{formatTime(msg.ts)}</div>
      </div>
    </div>
  )
}

export default function ChatView({ expenses, createExpense, updateExpense, deleteExpense, fetchExpenses, chatStore }) {
  const { messages, historyRef, lastExpenseRef, addMessage, pushHistory, clearChat } = chatStore
  
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [chipsVisible, setChipsVisible] = useState(true)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isThinking])

  const handleSend = async (text) => {
    const userText = (text || input).trim()
    if (!userText || isThinking) return
    setInput('')
    setChipsVisible(false)
    addMessage('user', userText)
    pushHistory('user', userText)
    setIsThinking(true)

    try {
      const aiJson = await processExpenseQuery(userText, historyRef.current)
      const { action, data, filters, target, response } = aiJson

      let extras = { action }
      let toastMsg = null

      // Execute the action
      if (action === 'create' && data?.amount) {
        const { data: created, error } = await createExpense(data)
        if (error) throw new Error(error.message)
        toastMsg = { type: 'success', msg: `₹${data.amount} added!` }
      }

      else if (action === 'read') {
        const { data: fetched } = await fetchExpenses(filters || {})
        extras.expenses = fetched || []
        if (!fetched || fetched.length === 0) {
          extras.content = response + '\n\nNo expenses found matching your filters.'
        }
      }

      else if (action === 'update') {
        let targetExpense = null
        if (target?.reference === 'last') {
          targetExpense = lastExpenseRef.current || expenses[0]
        } else if (target?.reference) {
          const refStr = target.reference.toLowerCase()
          targetExpense = expenses.find(e => 
            (e.description && e.description.toLowerCase().includes(refStr)) ||
            (e.category && e.category.toLowerCase().includes(refStr))
          )
        }
        if (!targetExpense) throw new Error('Could not find the expense to update.')

        const cleanData = {}
        for (const [key, value] of Object.entries(data || {})) {
          if (value !== null && value !== undefined && value !== '') {
            cleanData[key] = value
          }
        }
        if (Object.keys(cleanData).length === 0) throw new Error('No new values provided to update.')

        const { error } = await updateExpense(targetExpense.id, cleanData)
        if (error) throw new Error(error.message)
        toastMsg = { type: 'success', msg: 'Expense updated!' }
      }

      else if (action === 'delete') {
        let targetExpense = null
        if (target?.reference === 'last') {
          targetExpense = lastExpenseRef.current || expenses[0]
        } else if (target?.reference) {
          const refStr = target.reference.toLowerCase()
          targetExpense = expenses.find(e => 
            (e.description && e.description.toLowerCase().includes(refStr)) ||
            (e.category && e.category.toLowerCase().includes(refStr))
          )
        }
        if (!targetExpense) throw new Error('Could not find the expense to delete.')
        const { error } = await deleteExpense(targetExpense.id)
        if (error) throw new Error(error.message)
        toastMsg = { type: 'success', msg: 'Expense deleted!' }
      }

      else if (action === 'insight') {
        extras.showInsight = true
      }

      const aiMsg = response || 'Done!'
      addMessage('assistant', aiMsg, extras)
      pushHistory('assistant', aiMsg)
      if (toastMsg) {
        toastMsg.type === 'success' ? toast.success(toastMsg.msg) : toast.error(toastMsg.msg)
      }

    } catch (err) {
      console.error(err)
      addMessage('assistant', `⚠️ ${err.message || 'Something went wrong. Please try again.'}`)
      toast.error('Action failed')
    } finally {
      setIsThinking(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  return (
    <div className="chat-view">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-agent-info">
          <div className="agent-avatar">🤖</div>
          <div>
            <div className="agent-name">Atlas AI</div>
            <div className="agent-status"><span className="status-dot" /> Online · Powered by Groq LLaMA</div>
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => { clearChat(); setChipsVisible(true) }}>
          🔄 Clear
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">🌌</div>
            <div className="chat-empty-title">Hi, I'm Atlas!</div>
            <div className="chat-empty-subtitle">
              Your AI-powered financial assistant. Talk to me naturally — I understand things like
              <em> "spent ₹500 on groceries"</em>, <em>"show this month's expenses"</em>,
              or <em>"delete the last one"</em>.
            </div>
          </div>
        ) : (
          messages.map((msg, i) => (
            <Message key={i} msg={msg} allExpenses={expenses} />
          ))
        )}
        {isThinking && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick chips */}
      {chipsVisible && messages.length === 0 && (
        <div className="quick-chips">
          {QUICK_CHIPS.map(c => (
            <button key={c.label} className="chip" onClick={() => handleSend(c.text)}>{c.label}</button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="chat-input-area">
        <div className="chat-input-wrap">
          <textarea
            id="chat-input"
            ref={inputRef}
            className="chat-input"
            rows={1}
            placeholder="Tell Atlas about an expense, or ask anything…"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button id="send-btn" className="send-btn" onClick={() => handleSend()} disabled={!input.trim() || isThinking}>
            {isThinking ? <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : '➤'}
          </button>
        </div>
        <div style={{ fontSize: 11, color: '#334155', marginTop: 8, textAlign: 'center' }}>
          Press Enter to send · Shift+Enter for new line
        </div>
      </div>
    </div>
  )
}
