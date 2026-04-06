import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'

export function useExpenses(setLastExpense) {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [tableReady, setTableReady] = useState(null)

  const checkTable = useCallback(async () => {
    const { error } = await supabase.from('expenses').select('id').limit(1)
    setTableReady(!error)
    return !error
  }, [])

  const fetchExpenses = useCallback(async (filters = {}) => {
    setLoading(true)
    try {
      let query = supabase.from('expenses').select('*')
      if (filters.category) query = query.eq('category', filters.category)
      if (filters.date_range?.from) query = query.gte('date', filters.date_range.from)
      if (filters.date_range?.to) query = query.lte('date', filters.date_range.to)
      if (filters.sort === 'asc') query = query.order('date', { ascending: true })
      else query = query.order('created_at', { ascending: false })
      if (filters.limit) query = query.limit(filters.limit)

      const { data, error } = await query
      if (!error && data) setExpenses(data)
      return { data, error }
    } finally {
      setLoading(false)
    }
  }, [])

  const createExpense = useCallback(async (data) => {
    const payload = {
      amount: data.amount,
      category: data.category || 'Other',
      description: data.description || '',
      date: data.date || new Date().toISOString().split('T')[0],
      payment_method: data.payment_method || null
    }
    const { data: newExpense, error } = await supabase
      .from('expenses').insert([payload]).select().single()
    if (!error && newExpense) {
      if(setLastExpense) setLastExpense(newExpense)
      setExpenses(prev => [newExpense, ...prev])
    }
    return { data: newExpense, error }
  }, [setLastExpense])

  const updateExpense = useCallback(async (id, updates) => {
    const { data, error } = await supabase
      .from('expenses').update(updates).eq('id', id).select().single()
    if (!error && data) {
      if(setLastExpense) setLastExpense(data)
      setExpenses(prev => prev.map(e => e.id === id ? data : e))
    }
    return { data, error }
  }, [setLastExpense])

  const deleteExpense = useCallback(async (id) => {
    const { error } = await supabase.from('expenses').delete().eq('id', id)
    if (!error) setExpenses(prev => prev.filter(e => e.id !== id))
    return { error }
  }, [])

  useEffect(() => {
    checkTable().then(ok => { if (ok) fetchExpenses() })
  }, [checkTable, fetchExpenses])

  return {
    expenses, loading, tableReady,
    fetchExpenses,
    createExpense, updateExpense, deleteExpense, checkTable
  }
}
