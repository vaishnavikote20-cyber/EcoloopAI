import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SAMPLE_ITEMS } from '../data/sampleData';

const QUICK_PROMPTS = [
  'Find nearby items',
  'Free textbooks & lab coats',
  'Budget electronics under ₹500',
  'How does campus reuse help?',
];

export default function ReuseBot({ embedded = false }) {
  const [query, setQuery] = useState('');
  const [chat, setChat] = useState([
    {
      from: 'bot',
      text: 'Hi! I am ReuseBot. Tell me what you need on campus (e.g., "calculator", "lab coat", "books") and I will find matching listings!',
    },
  ]);
  const navigate = useNavigate();

  const handleAsk = (textToAsk) => {
    const q = (textToAsk ?? query).trim();
    if (!q) return;

    const lower = q.toLowerCase();
    const matches = SAMPLE_ITEMS.filter(
      item =>
        item.title.toLowerCase().includes(lower) ||
        item.category.toLowerCase().includes(lower) ||
        (lower.includes('free') && item.price === 0) ||
        (lower.includes('500') && item.price <= 500)
    ).slice(0, 2);

    let reply = '';
    if (lower.includes('help') || lower.includes('reuse')) {
      reply = 'Reusing 1 textbook or lab coat saves ~2.5 kg of waste and up to 80% of student costs!';
    } else if (matches.length > 0) {
      reply = `I found ${matches.length} matching item(s): ${matches.map(m => `${m.title} (${m.price === 0 ? 'Free' : `₹${m.price}`})`).join(', ')}.`;
    } else {
      reply = `I couldn't find an exact match for "${q}", but you can browse all campus listings!`;
    }

    setChat(prev => [...prev, { from: 'user', text: q }, { from: 'bot', text: reply, matches }]);
    if (!textToAsk) setQuery('');
  };

  return (
    <div style={{
      background: '#141821',
      border: '1px solid #262e3d',
      borderRadius: 16,
      padding: embedded ? 22 : 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      height: '100%',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 12,
          background: 'rgba(251, 191, 36, 0.16)', color: '#fbbf24',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '1px solid rgba(251, 191, 36, 0.35)',
        }}>
          <Bot size={22} />
        </div>
        <div>
          <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            ReuseBot <Sparkles size={14} color="#fbbf24" />
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Your Smart Campus Assistant</div>
        </div>
      </div>

      {/* Chat messages */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 8,
        maxHeight: 170, overflowY: 'auto', paddingRight: 4,
      }}>
        {chat.map((msg, idx) => (
          <div key={idx} style={{
            alignSelf: msg.from === 'user' ? 'flex-end' : 'flex-start',
            background: msg.from === 'user' ? '#fbbf24' : '#1c222e',
            color: msg.from === 'user' ? '#0b0e14' : '#e2e8f0',
            padding: '8px 12px',
            borderRadius: 12,
            fontSize: '0.84rem',
            maxWidth: '88%',
            fontWeight: msg.from === 'user' ? 600 : 400,
          }}>
            <div>{msg.text}</div>
            {msg.matches && msg.matches.length > 0 && (
              <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                {msg.matches.map(m => (
                  <button
                    key={m._id}
                    onClick={() => navigate(`/items/${m._id}`)}
                    style={{
                      background: 'rgba(251,191,36,0.18)',
                      color: '#fbbf24',
                      border: '1px solid rgba(251,191,36,0.4)',
                      borderRadius: 6,
                      padding: '3px 8px',
                      fontSize: '0.74rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    View {m.title.slice(0, 18)}…
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Quick prompts */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {QUICK_PROMPTS.map(p => (
          <button
            key={p}
            type="button"
            onClick={() => handleAsk(p)}
            style={{
              background: '#1c222e',
              color: '#cbd5e1',
              border: '1px solid #262e3d',
              borderRadius: 8,
              padding: '5px 10px',
              fontSize: '0.75rem',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleAsk(); }}
        style={{ display: 'flex', gap: 8, marginTop: 'auto' }}
      >
        <input
          type="text"
          placeholder="Type your query..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{
            flex: 1,
            background: '#0b0e14',
            border: '1px solid #262e3d',
            borderRadius: 999,
            padding: '9px 14px',
            color: '#f8fafc',
            fontSize: '0.85rem',
            outline: 'none',
            fontFamily: 'inherit',
          }}
        />
        <button
          type="submit"
          aria-label="Send to ReuseBot"
          style={{
            width: 38, height: 38, borderRadius: '50%',
            background: '#fbbf24', color: '#0b0e14',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
