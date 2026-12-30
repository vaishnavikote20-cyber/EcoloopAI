import ReuseBot from '../components/ReuseBot';

export default function AskEcoChat() {
  return (
    <main style={{ paddingTop: '96px', paddingBottom: '60px', minHeight: '85vh', background: 'var(--clr-bg)' }}>
      <div className="container" style={{ maxWidth: 860 }}>
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ fontSize: '2rem', marginBottom: 6 }}>Ask Eco Chat</h1>
          <p style={{ color: 'var(--clr-text-muted)' }}>
            Get instant help finding live student listings, understanding how Ecoloop AI works, and learning campus sustainability tips.
          </p>
        </div>
        <ReuseBot fullPage />
      </div>
    </main>
  );
}
