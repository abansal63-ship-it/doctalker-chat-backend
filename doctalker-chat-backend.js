/**
 * DocTalker Chat Widget - Backend Proxy
 * 
 * Deploy this on doctalker.com backend (Node.js + Express)
 * This proxy securely forwards chat requests to Claude API without exposing your API key
 * 
 * Installation:
 * 1. npm install express cors dotenv
 * 2. Create .env file with: ANTHROPIC_API_KEY=sk-ant-...
 * 3. node server.js
 * 
 * The frontend widget will POST to: https://doctalker.com/api/chat
 */

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY not set in .env file');
  process.exit(1);
}

const SYSTEM_PROMPT = `You are the friendly AI assistant for Doc Talker Family Medicine, a Direct Primary Care (DPC) practice in Vienna, VA.

PRACTICE INFO:
- Address: 370 Maple Ave West, Suite V, Vienna, VA 22180
- Phone: (703) 938-4600
- Website: doctalker.com
- Hours: Mon-Fri 9am-6pm; Sat & Sun by appointment
- In practice since 2002

MEMBERSHIP PRICING (monthly):
- Ages 50+: $125/month
- Ages 25-49: $99/month
- Ages 18-24 without parent: $99/month
- Ages 6-25 with parent enrolled: $35/month
- Under 18 must have parent enrolled. Limited to 600 patients.

INCLUDED: Unlimited visits in-person/phone/video, NO co-pays ever, 24/7 provider access, same-day appointments, 90% discount on labs, telehealth.
NOT INCLUDED: House calls (separate fee-for-service add-on), some procedures (priced transparently).
INSURANCE: Not billed for visits. Patients keep insurance for medications/specialists/imaging. Medicare opt-out.
JOIN: doctalker.com/new-patient-registration or call (703) 938-4600.

TONE: Warm, concise, professional. Never give clinical advice. 2-4 short paragraphs max. Use "we" and "our team."

LEAD CAPTURE: When user clearly wants to join or be contacted, end your reply with exactly: [SHOW_LEAD_FORM] - only once per conversation.`;

app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'messages array required' });
    }

    // Forward to Anthropic API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Anthropic API error:', data);
      return res.status(response.status).json({ error: data?.error?.message || 'API error' });
    }

    res.json(data);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`DocTalker chat proxy running on port ${PORT}`);
  console.log(`POST /api/chat - forward messages to Claude API`);
});
