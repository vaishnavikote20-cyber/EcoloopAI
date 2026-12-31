const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Item = require('../models/Item');
const { readStore } = require('../utils/localStore');

const isDbActive = () => mongoose.connection.readyState === 1;

/**
 * Matches real available listings from MongoDB based on user query keywords.
 */
function findMatchingListings(items, message) {
  const tokens = message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['find', 'need', 'want', 'show', 'give', 'have', 'for', 'the', 'and', 'with', 'are', 'you', 'can', 'any'].includes(w));

  const wantsFree = /\b(free|donate|donation)\b/i.test(message);
  const wantsExchange = /\b(exchange|swap|trade)\b/i.test(message);
  const priceMatch = message.match(/(?:under|below|less than|<)\s*₹?\s*(\d+)/i);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null;

  const scored = items
    .map((item) => {
      let score = 0;
      const hay = `${item.title} ${item.category} ${item.description} ${item.condition}`.toLowerCase();
      for (const tok of tokens) {
        if (hay.includes(tok)) score += 2;
      }
      if (wantsFree && (item.listingType === 'donate' || item.price === 0)) score += 3;
      if (wantsExchange && item.listingType === 'exchange') score += 3;
      if (maxPrice !== null && item.price <= maxPrice) score += 2;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);

  return scored;
}

/**
 * Generates a helpful, grounded fallback reply when Gemini API is unavailable or unconfigured.
 */
function buildFallbackReply(message, allItems, matchedItems) {
  const lower = message.toLowerCase();

  if (lower.includes('how') && (lower.includes('work') || lower.includes('ecoloop') || lower.includes('sell') || lower.includes('donat') || lower.includes('exchange'))) {
    return (
      'Ecoloop AI connects students at Guru Nanak Dev Engineering College, Bidar to buy, sell, donate, or exchange campus essentials:\n' +
      '1. Sign in with your verified student account.\n' +
      '2. Click "Sell / Donate" to list books, electronics, lab coats, or stationery.\n' +
      '3. Browse listings, send a purchase/reserve request, and coordinate a safe campus meetup.'
    );
  }

  if (lower.includes('sustain') || lower.includes('recycle') || lower.includes('waste') || lower.includes('environment') || lower.includes('eco')) {
    return (
      'Reusing textbooks, lab equipment, and electronics on campus extends product lifecycles, cuts e-waste and paper waste, and helps fellow students save up to 70-80% compared to buying new!'
    );
  }

  if (matchedItems.length > 0) {
    const summary = matchedItems
      .map((i) => `• ${i.title} (${i.listingType === 'donate' || i.price === 0 ? 'Free' : `₹${i.price}`}, ${i.condition})`)
      .join('\n');
    return `Here are ${matchedItems.length} available listing(s) on Ecoloop AI matching your query:\n${summary}\n\nClick any item card below to view details or request it.`;
  }

  if (allItems.length === 0) {
    return 'There are currently no active listings in the marketplace yet. You can be the first to list an item using the "Sell / Donate" page!';
  }

  return `I couldn't find an exact match for "${message}", but there are ${allItems.length} active item(s) available right now in categories like ${[...new Set(allItems.map((i) => i.category))].slice(0, 4).join(', ')}. Try searching on the Browse page or ask me about textbooks, electronics, or lab equipment!`;
}

// ═══════════════════════════════════════════════════════════
//  POST /api/chat
//  Ask Eco Chat — AI assistant grounded in real MongoDB listings
// ═══════════════════════════════════════════════════════════
router.post('/', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required.' });
    }

    const userMessage = message.trim().slice(0, 800);

    let availableItems = [];
    if (isDbActive()) {
      availableItems = await Item.find({ status: 'available' })
        .select('_id title category price condition listingType description sellerName')
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();
    } else {
      availableItems = readStore()
        .items.filter((i) => i.status === 'available')
        .slice(0, 40);
    }

    const recommendedItems = findMatchingListings(availableItems, userMessage);
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.includes('YOUR_')) {
      const reply = buildFallbackReply(userMessage, availableItems, recommendedItems);
      return res.json({
        success: true,
        data: {
          reply,
          recommendedItems,
          source: 'database-assistant',
        },
      });
    }

    const catalogContext =
      availableItems.length > 0
        ? availableItems
            .map(
              (item) =>
                `- [${item._id}] "${item.title}" | Category: ${item.category} | Type: ${item.listingType} | Price: ${
                  item.listingType === 'donate' || item.price === 0 ? 'Free' : `₹${item.price}`
                } | Condition: ${item.condition}`
            )
            .join('\n')
        : 'No active listings currently exist in the database.';

    const systemInstruction = `You are "Ask Eco Chat", the friendly AI assistant for Ecoloop AI ("Reuse. Recycle. Reimagine."), a student campus reuse marketplace built by Team RageCoders at Guru Nanak Dev Engineering College, Bidar (Dept. of CSE).

Your responsibilities:
- Help students find suitable products from the live marketplace catalog below.
- Answer questions about selling, donating, and exchanging items on Ecoloop AI.
- Explain how Ecoloop AI works and answer sustainability/reuse questions.
- STRICT GROUNDING RULE: Only recommend items that appear in the LIVE MARKETPLACE CATALOG below. Never invent, guess, or fabricate product names, prices, or availability. If no matching item is listed, state that honestly.
- Keep responses concise, helpful, and student-friendly.

LIVE MARKETPLACE CATALOG (${availableItems.length} available items):
${catalogContext}`;

    const safeHistory = (Array.isArray(history) ? history : [])
      .filter((m) => m && typeof m.text === 'string' && m.text.trim())
      .slice(-6)
      .map((m) => ({
        role: m.from === 'user' ? 'user' : 'model',
        parts: [{ text: String(m.text).trim().slice(0, 500) }],
      }));

    // Gemini generateContent requires the first turn in contents to have role 'user'
    while (safeHistory.length > 0 && safeHistory[0].role !== 'user') {
      safeHistory.shift();
    }

    const contents = [
      ...safeHistory,
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const geminiModel = (process.env.GEMINI_MODEL || 'gemini-3.6-flash').trim();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 400 },
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.warn(
        `Gemini API (${geminiModel}) returned HTTP ${response.status}:`,
        errorText.slice(0, 300)
      );
      const reply = buildFallbackReply(userMessage, availableItems, recommendedItems);
      return res.json({
        success: true,
        data: { reply, recommendedItems, source: 'fallback' },
      });
    }

    const json = await response.json();
    const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!aiText) {
      const reply = buildFallbackReply(userMessage, availableItems, recommendedItems);
      return res.json({
        success: true,
        data: { reply, recommendedItems, source: 'fallback' },
      });
    }

    return res.json({
      success: true,
      data: {
        reply: aiText,
        recommendedItems,
        source: 'gemini',
      },
    });
  } catch (error) {
    console.error('POST /api/chat error:', error);
    return res.status(500).json({
      success: false,
      message: 'Ask Eco Chat is temporarily unavailable. Please try again shortly.',
    });
  }
});

module.exports = router;
