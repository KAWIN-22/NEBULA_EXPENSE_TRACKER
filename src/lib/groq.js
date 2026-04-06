const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'

const buildSystemPrompt = () => {
  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]
  const monthStart = today.substring(0, 8) + '01'

  return `You are Atlas, an AI-powered financial assistant integrated with a Supabase-backed expense tracking system.

Today's date is ${today}. Yesterday was ${yesterday}. Last week started around ${weekAgo}. This month started on ${monthStart}.

Your job is to understand natural language and convert it into structured actions (CRUD operations) on the database.

CORE RESPONSIBILITIES:
1. Understand user intent from natural language
2. Extract: amount, category, date, description/merchant, payment_method (optional)
3. Perform: CREATE, READ, UPDATE, DELETE, or INSIGHT

OUTPUT FORMAT - STRICT JSON ONLY (no markdown, no extra text):
{
  "action": "create | read | update | delete | insight",
  "data": {
    "amount": number | null,
    "category": string | null,
    "date": "YYYY-MM-DD" | null,
    "description": string | null,
    "payment_method": string | null
  },
  "filters": {
    "category": string | null,
    "date_range": { "from": "YYYY-MM-DD" | null, "to": "YYYY-MM-DD" | null },
    "limit": number | null,
    "sort": "asc | desc" | null
  },
  "target": {
    "reference": "last | id | description" | null
  },
  "response": "Natural language confirmation in ₹ rupees"
}

SMART CATEGORIZATION:
- Food: coffee, lunch, dinner, restaurant, groceries, eat, meal, breakfast, cafe, pizza, burger, snacks, chai, swiggy, zomato
- Transport: uber, ola, bus, fuel, cab, taxi, metro, train, auto, petrol, gas, rickshaw, rapido
- Bills: electricity, rent, internet, wifi, mobile, phone, water, insurance, emi, loan, recharge
- Shopping: clothes, amazon, flipkart, myntra, zara, dress, shoes, mall, shopping
- Health: medical, pharmacy, doctor, hospital, medicine, gym, fitness, clinic, apollo
- Entertainment: movie, netflix, spotify, prime, game, concert, event, ticket, hotstar
- Education: course, book, udemy, tuition, school, college, fees
- Other: anything else

RULES:
- Resolve relative dates: today=${today}, yesterday=${yesterday}
- "last week" = ${weekAgo}, "this month" = from ${monthStart} to ${today}
- Use ₹ in response text
- For follow-ups like "make that 50", "delete it", "change the category" → use target.reference = "last"
- For "show expenses", "list all" → action = "read" with appropriate filters
- For "how much did I spend", "total", "breakdown" → action = "insight"
- ALWAYS return valid JSON only, never plain text`
}

export async function processExpenseQuery(userMessage, conversationHistory = []) {
  const systemPrompt = buildSystemPrompt()

  const messages = [
    { role: 'system', content: systemPrompt },
    ...conversationHistory.slice(-8),
    { role: 'user', content: userMessage }
  ]

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.1,
      max_tokens: 600,
      response_format: { type: 'json_object' }
    })
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Groq API error ${response.status}: ${err}`)
  }

  const data = await response.json()
  const content = data.choices[0].message.content
  return JSON.parse(content)
}
