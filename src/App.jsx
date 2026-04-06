import { useState } from 'react'
import { Toaster } from 'react-hot-toast'
import { useExpenses } from './hooks/useExpenses'
import { useChatStore } from './hooks/useChatStore'
import Sidebar from './components/Sidebar'
import DashboardView from './components/DashboardView'
import ChatView from './components/ChatView'
import ExpensesView from './components/ExpensesView'
import SetupModal from './components/SetupModal'

export default function App() {
  const [view, setView] = useState('dashboard')
  const [showSetup, setShowSetup] = useState(false)

  const chatStore = useChatStore()
  
  const {
    expenses, loading, tableReady,
    fetchExpenses,
    createExpense, updateExpense, deleteExpense, checkTable
  } = useExpenses(chatStore.setLastExpense)

  // Show setup modal when table isn't ready
  const handleSetupDismiss = async () => {
    const ok = await checkTable()
    if (ok) {
      setShowSetup(false)
      fetchExpenses()
    } else {
      alert('Table still not found. Please run the SQL in your Supabase dashboard first.')
    }
  }

  // Trigger setup modal if table check failed
  if (tableReady === false && !showSetup) {
    setTimeout(() => setShowSetup(true), 0)
  }

  return (
    <>
      <div className="app-bg" />
      <div className="app">
        <Sidebar view={view} setView={setView} expenses={expenses} />

        <main className="main-content">
          {view === 'dashboard' && (
            <DashboardView expenses={expenses} />
          )}

          {view === 'chat' && (
            <ChatView
              expenses={expenses}
              createExpense={createExpense}
              updateExpense={updateExpense}
              deleteExpense={deleteExpense}
              fetchExpenses={fetchExpenses}
              chatStore={chatStore}
            />
          )}

          {view === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              loading={loading}
              onDelete={deleteExpense}
              onUpdate={updateExpense}
            />
          )}
        </main>
      </div>

      {showSetup && <SetupModal onDismiss={handleSetupDismiss} />}

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(17,24,39,0.95)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#f1f5f9',
            fontFamily: 'Inter, sans-serif',
            fontSize: '13px',
            borderRadius: '12px',
            padding: '12px 16px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
        }}
      />
    </>
  )
}
