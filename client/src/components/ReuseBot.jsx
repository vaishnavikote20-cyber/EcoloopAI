import { useState } from 'react';
import { Bot, Send, Sparkles, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { chatAPI } from '../services/api';

const QUICK_PROMPTS = [
  'Find available textbooks or notes',
  'Show free / donated items',
  'How do selling, donating & exchanging work?',
  'How does Ecoloop AI help sustainability?',
];

export default function ReuseBot({ embedded = false, fullPage = false }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState([
    {
      from: 'bot',
      text: 'Hi! I am Ask Eco Chat, your Ecoloop AI assistant. Ask me to find available campus listings, explain how selling/donating/exchanging works, or share sustainability tips!',
    },
  ]);
  const navigate = useNavigate();

  const handleAsk = async (textToAsk) => {
    const q = (textToAsk ?? query).trim();
    if (!q || loading) return;

    const userMsg = { from: 'user', text: q };
    const nextHistory = [...chat, userMsg];
    setChat(nextHistory);
    if (!textToAsk) setQuery('');
    setLoading(true);

    try {
      const res = await chatAPI.send(q, chat);
      const reply = res.data?.data?.reply || 'I could not process that right now. Please try again.';
      const matches = res.data?.data?.recommendedItems || [];
      setChat((prev) => [...prev, { from: 'bot', text: reply, matches }]);
    } catch (err) {
      setChat((prev) => [
        ...prev,
        {
          from: 'bot',
          isError: true,
          text: err.message || 'Ask Eco Chat is temporarily unavailable. You can browse all live listings on the Browse page.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: '#141821',
      border: '1px solid #262e3d',
      borderRadius: 16,
      padding: embedded || fullPage ? 24 : 18,
      display: 'flex',
      flexDirection: 'column',
      gap: 14,
      height: fullPage ? '540px' : '100%',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 42, height: 42, borderRadius: 12,
          background: 'rgba(251, 191, 36, 0.16)', color: '#fbbf24',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: '1px solid rgba(251, 191, 36, 0.35)',
        }}>
          <Bot size={22} />
        </div>
        <div>
          <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            Ask Eco Chat <Sparkles size={14} color="#fbbf24" />
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Ecoloop AI Smart Campus Assistant</div>
        </div>
      </div>

      {/* Chat messages */}
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 10,
        flex: 1, minHeight: fullPage ? 280 : 170, maxHeight: fullPage ? 'none' : 240,
        overflowY: 'auto', paddingRight: 4,
      }}>
        {chat.map((msg, idx) => (
          <div key={idx} style={{
            alignSelf: msg.from === 'user' ? 'flex-end' : 'flex-start',
            background: msg.from === 'user' ? '#fbbf24' : msg.isError ? 'rgba(239, 68, 68, 0.14)' : '#1c222e',
            border: msg.isError ? '1px solid rgba(239, 68, 68, 0.45)' : 'none',
            color: msg.from === 'user' ? '#0b0e14' : msg.isError ? '#fecaca' : '#e2e8f0',
            padding: '10px 14px',
            borderRadius: 12,
            fontSize: '0.86rem',
            lineHeight: 1.5,
            maxWidth: '88%',
            whiteSpace: 'pre-line',
            fontWeight: msg.from === 'user' ? 600 : 400,
          }}>
            <div>{msg.text}</div>
            {msg.matches && msg.matches.length > 0 && (
              <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                {msg.matches.map((m) => (
                  <button
                    key={m._id}
                    onClick={() => navigate(`/items/${m._id}`)}
                    style={{
                      background: 'rgba(251,191,36,0.18)',
                      color: '#fbbf24',
                      border: '1px solid rgba(251,191,36,0.4)',
                      borderRadius: 6,
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    {m.title.slice(0, 24)} ({m.listingType === 'donate' || m.price === 0 ? 'Free' : `₹${m.price}`})
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', color: '#94a3b8', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} /> Thinking...
          </div>
        )}
      </div>

      {/* Quick prompts */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => handleAsk(prompt)}
            style={{
              background: '#1c222e',
              border: '1px solid #2e384b',
              color: '#cbd5e1',
              borderRadius: 999,
              padding: '5px 10px',
              fontSize: '0.74rem',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAsk();
        }}
        style={{ display: 'flex', gap: 8 }}
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about listings, donating, exchanging, or reuse..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 10,
            border: '1px solid #2e384b',
            background: '#0e1219',
            color: '#f8fafc',
            fontSize: '0.88rem',
            outline: 'none',
            fontFamily: 'inherit',
          }}
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          style={{
            padding: '10px 16px',
            borderRadius: 10,
            border: 'none',
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
            color: '#0b0e14',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontFamily: 'inherit',
          }}
        >
          <Send size={15} /> Send
        </button>
      </form>
    </div>
  );
}
