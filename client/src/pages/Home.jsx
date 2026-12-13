import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ArrowRight, Heart, Upload, Handshake
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import CollegeLogo from '../components/CollegeLogo';
import './Home.css';

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { items, toggleWishlist, isWishlisted, sendPurchaseRequest } = useApp();

  const filteredItems = items.slice(0, 4);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(searchQuery.trim() ? `/browse?search=${encodeURIComponent(searchQuery.trim())}` : '/browse');
  };

  return (
    <main className="crh-home">
      {/* ══════════════════════ HERO SECTION ══════════════════════ */}
      <section className="crh-hero">
        <div className="container crh-hero-grid">
          <div className="crh-hero-left">
            <h1>
              Reuse Today,<br />
              <span className="crh-gold">Greener Tomorrow</span>
            </h1>
            <p className="crh-hero-sub">
              Buy • Sell • Donate • Reuse<br />
              All in One Campus Platform!
            </p>

            <form className="crh-hero-search" onSubmit={handleSearch}>
              <Search size={17} color="#94a3b8" />
              <input
                type="text"
                placeholder="Search items, textbooks, electronics..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <button type="submit">Search</button>
            </form>
          </div>

          <div className="crh-hero-right" aria-hidden="true">
            <div className="crh-recycle-glow">
              <CollegeLogo size={160} variant="dark" />
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════ BROWSE ITEMS PREVIEW ══════════════════════ */}
      <section className="crh-section">
        <div className="container">
          <div className="crh-section-head">
            <div>
              <h2>Browse Items</h2>
              <p>Give a new life to pre-loved campus items!</p>
            </div>
            <Link to="/browse" className="crh-link-gold">View All <ArrowRight size={15} /></Link>
          </div>

          <div className="crh-browse-layout" style={{ gridTemplateColumns: '1fr' }}>
            {/* 4-Card Grid */}
            <div className="crh-items-grid">
              {filteredItems.map(item => {
                const wishlisted = isWishlisted(item._id);
                return (
                  <div key={item._id} className="crh-item-card">
                    <Link to={`/items/${item._id}`} className="crh-item-img">
                      <img src={item.imageURL} alt={item.title} loading="lazy" />
                      <span className={`crh-price-badge ${item.price === 0 ? 'free' : ''}`}>
                        {item.price === 0 ? (item.listingType === 'donate' ? 'DONATE' : 'FREE') : `₹${item.price}`}
                      </span>
                    </Link>
                    <div className="crh-item-body">
                      <Link to={`/items/${item._id}`} className="crh-item-title">{item.title}</Link>
                      <div className="crh-item-meta">
                        {item.price === 0 ? 'Free' : `₹${item.price}`} • {item.condition}
                      </div>
                      <div className="crh-item-actions">
                        <button
                          className="crh-btn-gold-sm"
                          onClick={() => sendPurchaseRequest(item)}
                        >
                          {item.price === 0 ? 'Request' : 'Buy Now'}
                        </button>
                        <button
                          className={`crh-wish-btn ${wishlisted ? 'active' : ''}`}
                          onClick={() => toggleWishlist(item._id)}
                          aria-label="Toggle wishlist"
                        >
                          <Heart size={16} fill={wishlisted ? '#fbbf24' : 'none'} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════ HOW CAMPUS REUSE HUB WORKS ══════════════════════ */}
      <section className="crh-section" id="how-it-works">
        <div className="container">
          <div className="crh-section-head">
            <div>
              <h2>How Campus Reuse Hub Works</h2>
              <p>Three simple steps to buy, sell, or donate on campus</p>
            </div>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '20px',
          }}>
            {[
              {
                step: '01',
                icon: <Upload size={24} color="#0b0f19" />,
                title: 'List or Donate Items',
                desc: 'Post textbooks, lab coats, electronics, or dorm essentials in seconds with a price or as a free donation.',
              },
              {
                step: '02',
                icon: <Search size={24} color="#0b0f19" />,
                title: 'Browse Campus Listings',
                desc: 'Search and filter pre-loved items listed by fellow students across your campus community.',
              },
              {
                step: '03',
                icon: <Handshake size={24} color="#0b0f19" />,
                title: 'Connect & Exchange',
                desc: 'Send a purchase or donation request, meet safely on campus, and give items a second life.',
              },
            ].map((card) => (
              <div key={card.step} style={{
                background: 'var(--clr-surface)',
                border: '1px solid var(--clr-border)',
                borderRadius: 16,
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{
                    width: 46, height: 46, borderRadius: 12,
                    background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {card.icon}
                  </div>
                  <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'rgba(251, 191, 36, 0.28)' }}>
                    {card.step}
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: 'var(--clr-text)' }}>
                  {card.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--clr-text-muted)', lineHeight: 1.55 }}>
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
