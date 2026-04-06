import { useState, useRef, useEffect, useCallback } from 'react'

const STORAGE_KEY_MESSAGES = 'nebula_chat_messages'
const STORAGE_KEY_HISTORY  = 'nebula_conv_history'
const STORAGE_KEY_LAST_EXP = 'nebula_last_expense'
const MAX_MESSAGES = 100   // keep UI lean
const MAX_HISTORY  = 20    // Groq context window (in pairs)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch { return fallback }
}

function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}

export function useChatStore() {
  // ── UI messages (shown in chat) ──
  const [messages, setMessages] = useState(() => load(STORAGE_KEY_MESSAGES, []))

  // ── Groq conversation history (role/content pairs) ──
  const historyRef = useRef(load(STORAGE_KEY_HISTORY, []))

  // ── Last referenced expense ──
  const [lastExpense, setLastExpenseState] = useState(() => load(STORAGE_KEY_LAST_EXP, null))
  const lastExpenseRef = useRef(lastExpense)

  // Persist messages whenever they change
  useEffect(() => {
    save(STORAGE_KEY_MESSAGES, messages.slice(-MAX_MESSAGES))
  }, [messages])

  // ── Helpers ──
  const addMessage = useCallback((role, content, extras = {}) => {
    const msg = { id: Date.now() + Math.random(), role, content, ts: Date.now(), ...extras }
    setMessages(prev => {
      const next = [...prev, msg]
      return next.slice(-MAX_MESSAGES)
    })
    return msg
  }, [])

  const pushHistory = useCallback((role, content) => {
    historyRef.current = [
      ...historyRef.current,
      { role, content }
    ].slice(-MAX_HISTORY)
    save(STORAGE_KEY_HISTORY, historyRef.current)
  }, [])

  const setLastExpense = useCallback((exp) => {
    lastExpenseRef.current = exp
    setLastExpenseState(exp)
    save(STORAGE_KEY_LAST_EXP, exp)
  }, [])

  const clearChat = useCallback(() => {
    setMessages([])
    historyRef.current = []
    save(STORAGE_KEY_MESSAGES, [])
    save(STORAGE_KEY_HISTORY, [])
  }, [])

  return {
    messages,
    historyRef,
    lastExpense,
    lastExpenseRef,
    addMessage,
    pushHistory,
    setLastExpense,
    clearChat,
  }
}
