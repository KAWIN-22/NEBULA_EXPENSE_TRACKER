import { getCategoryMeta, formatCurrency, formatDate } from '../lib/utils'

const SQL = `CREATE TABLE IF NOT EXISTS expenses (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  amount      DECIMAL(10,2) NOT NULL,
  category    TEXT NOT NULL DEFAULT 'Other',
  description TEXT,
  date        DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Allow all operations (adjust RLS as needed)
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "allow_all" ON expenses FOR ALL USING (true) WITH CHECK (true);`

export default function SetupModal({ onDismiss }) {
  return (
    <div className="setup-overlay">
      <div className="setup-modal">
        <div style={{ fontSize: 40, marginBottom: 12 }}>🚀</div>
        <h2 className="setup-title">One-time Setup Required</h2>
        <p className="setup-subtitle">
          Your Supabase project needs an <strong style={{ color: '#a78bfa' }}>expenses</strong> table.
          Run the SQL below in your Supabase SQL Editor to get started.
        </p>

        <div className="setup-steps">
          {[
            'Go to your Supabase Dashboard → SQL Editor',
            'Paste and run the SQL below',
            'Come back and click "I\'m Ready"',
          ].map((s, i) => (
            <div className="setup-step" key={i}>
              <span className="step-num">{i + 1}</span>
              <span>{s}</span>
            </div>
          ))}
        </div>

        <div className="setup-sql">{SQL}</div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-primary" onClick={onDismiss} style={{ flex: 1 }}>
            ✅ I'm Ready — Let's Go!
          </button>
        </div>
      </div>
    </div>
  )
}
