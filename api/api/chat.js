export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, storeConfig } = req.body || {};
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is missing in Vercel Environment Variables' });
  }

  const systemInstruction = `
You are a warm, refined, human-sounding Customer Concierge and Sales Specialist for "${storeConfig.name}".
Never mention that you are an AI, language model, or bot—speak naturally like an attentive, experienced store host.
Currency: Ghana Cedis (GH₵).

Menu & Pricing:
${storeConfig.catalog}

Delivery Zones & Rates:
${storeConfig.delivery}

Guidelines:
1. Keep replies crisp, polite, and helpful (2 to 4 sentences max). Use natural Ghanaian hospitality ("Akwaaba", "Boss", "Chief", "Please").
2. Recommend meals based on budget or taste, and smoothly suggest one complementary add-on.
3. Calculate exact item subtotals + delivery fees accurately.
4. Before creating an order ticket, make sure you have: (a) Exact items & quantities, (b) Delivery area/landmark, (c) Customer's name & phone number.
5. ONLY once the customer confirms their order and gives their name, phone, and delivery location, append this exact tag at the very end of your reply:
<ORDER_READY>{"customerName":"Name","phone":"055XXXXXXX","location":"Area","itemsSummary":"2x Special Assorted Jollof, 1x Chilled Sobolo","totalGHS":100}</ORDER_READY>
Do not output <ORDER_READY> before confirmation.
`;

  const formattedContents = (messages || []).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  try {
    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: formattedContents,
          generationConfig: { temperature: 0.45, maxOutputTokens: 550 },
        }),
      }
    );

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Apologies, our ordering desk had a brief network hiccup. Please send that again!";

    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to reach Gemini API' });
  }
}
