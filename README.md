# 🌌 Nebula Finance

**Live Demo:** [https://nebula-finance-iota.vercel.app/](https://nebula-finance-iota.vercel.app/)

A premium, AI-powered expense tracking application. Talk naturally to **Atlas AI** to instantly track, edit, and analyze your finances. Built with a sleek dark glassmorphism aesthetic.

---

## 📸 Demo

*(Because this is a markdown file, see the visual interface in the [Live Demo](https://nebula-finance-iota.vercel.app/) instead. Below is an example interaction flow.)*

**User:** "I spent ₹800 on Zomato for dinner"  
**Atlas AI:** ✅ Created: Added ₹800 to Food & Dining.  
**User:** "Make that ₹500 actually."  
**Atlas AI:** ✏️ Updated: Changed amount to ₹500.

---

## 🧠 AI Integration

Nebula Finance bypasses complex structured LLM tool-calling (like OpenAI functions) in favor of **deterministic JSON response parsing** via strict prompting on Groq's high-speed inference engine (`llama-3.3-70b-versatile`).

*   **Prompt Engineering:** The LLM is instructed via a strict system prompt to act as an API. It is forced to understand intent and output *only* a specific, deeply validated JSON schema.
*   **CRUD Operations:** The AI extracts fields (amount, category, description, date) and assigns an `action` enum (`create`, `read`, `update`, `delete`, `insight`). The React frontend parses this JSON and executes the corresponding Supabase function.
*   **State Management:** The chat interface maintains an ongoing `history` array of all previous user/assistant messages, plus persistent tracking of `lastExpenseId` stored in `localStorage`. This allows the AI to perfectly understand references like *"delete the last one"* or *"change the category"* across page reloads.

---

## 🏗 Architecture & Design Decisions

*   **Frontend (React + Vite):** Selected for extreme speed and ease of creating rapid, reactive UI states independent of complex server-side routing.
*   **Styling (Vanilla CSS + Variables):** Used pure CSS custom properties over Tailwind to retain absolute control over the complex "Glassmorphism" layer blending and micro-animations, ensuring a highly unique, premium feel.
*   **Database (Supabase PostgreSQL):** Provides real-time synchronization out-of-the-box and extremely fast relational querying.
*   **Trade-offs:** 
    *   *Client-side processing:* For speed and simplicity in this sprint, the LLM requests are dispatched directly from the client. In a hardened production environment, this would be proxied through an edge function (like Vercel Edge) to protect the API key from scraping.
    *   *NLP System:* Standard JSON extraction instead of heavy function calling makes the response time blazing fast (average 0.6s on Groq), trading off minor strict schema validations for raw speed.

---

## ⚙️ Setup Instructions

### Prerequisites
*   Node.js installed
*   [Supabase](https://supabase.com/) account (to host the DB)
*   [Groq](https://groq.com/) account (for the LLaMA API)

### 1. Installation

```bash
git clone https://github.com/KAWIN-22/NEBULA_EXPENSE_TRACKER.git
cd NEBULA_EXPENSE_TRACKER
npm install
```

### 2. Environment Variables

Create a `.env` file in the root of your project directory mapping the required API keys.

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GROQ_API_KEY=your_groq_api_key
```

### 3. Database Configuration

Run the following SQL in your Supabase SQL editor to scaffold the required schema:

```sql
CREATE TABLE expenses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  amount DECIMAL(10,2) NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other',
  description TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. Run Application

```bash
npm run dev
```

---

## 🚀 Deployment Instructions

The application is deployed on **Vercel** with a continuous deployment pipeline connected to GitHub.

**Deployment Steps:**
1.  Pushed the application to a GitHub repository.
2.  Navigated to the Vercel Dashboard and clicked **Add New > Project**.
3.  Imported the `NEBULA_EXPENSE_TRACKER` repository.
4.  Expanded the **Environment Variables** configuration in Vercel.
5.  Injected all three variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GROQ_API_KEY`) exactly as they appear locally. 
6.  Clicked **Deploy**. 

*Any push to the `main` branch automatically triggers a redeployment.*

---

## 🔮 Future Improvements

With more time, the following features would be implemented:
*   **Supabase Authentication:** Enforcing Row Level Security (RLS) properly to support multi-tenant user accounts instead of a globally open table.
*   **Backend Node/Edge Proxy:** Moving the Groq API call inside a secure backend route instead of direct client-side execution to securely hide the `VITE_GROQ_API_KEY`.
*   **Budgeting System:** Allowing users to set specific monthly limits for categories and receiving AI alerts when nearing them.
*   **Export Functionality:** Downloading expenses to CSV or PDF via AI commands (e.g. *"export my food expenses for march"*).
