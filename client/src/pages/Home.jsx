import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, ArrowRight, Heart, Upload, Handshake,
  GraduationCap, Users, Award, Sparkles, Loader2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { itemsAPI } from '../services/api';
import { SAMPLE_ITEMS } from '../data/sampleData';
import CollegeLogo from '../components/CollegeLogo';
import './Home.css';

const TEAM_MEMBERS = [
  { role: 'Team Member 1', name: 'Vaishnavi', usn: '3GN24CS171' },
  { role: 'Team Member 2', name: 'Shreya', usn: '3GN24CS142' },
  { role: 'Team Member 3', name: 'Vaishnavi Shastri', usn: '3GN24CS172' },
];

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [recentItems, setRecentItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const navigate = useNavigate();
  const { toggleWishlist, isWishlisted } = useApp();

  useEffect(() => {
    let cancelled = false;
    itemsAPI
      .getAll({ limit: 4, sort: 'newest' })
      .then((res) => {
        if (!cancelled) {
          const live = res.data?.data?.items || [];
          setRecentItems(live.length > 0 ? live : SAMPLE_ITEMS.slice(0, 4));
        }
      })
      .catch(() => {
        if (!cancelled) setRecentItems(SAMPLE_ITEMS.slice(0, 4));
      })
      .finally(() => {
        if (!cancelled) setLoadingItems(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 9999,
              background: 'rgba(251, 191, 36, 0.14)',
              border: '1px solid rgba(251, 191, 36, 0.35)',
              color: '#fbbf24',
              fontSize: '0.82rem',
              fontWeight: 700,
              marginBottom: 14,
            }}>
              <Sparkles size={14} /> Ecoloop AI • Reuse. Recycle. Reimagine.
            </div>

            <h1>
              Reuse Today,<br />
              <span className="crh-gold">Greener Tomorrow</span>
            </h1>
            <p className="crh-hero-sub">
              Buy • Sell • Donate • Exchange<br />
              Guru Nanak Dev Engineering College, Bidar — Dept. of CSE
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

            <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
              <Link to="/browse" className="btn btn-primary btn-sm">
                Explore Marketplace
              </Link>
              <Link to="/ask-eco" className="btn btn-outline btn-sm">
                <Sparkles size={14} /> Ask Eco Chat
              </Link>
            </div>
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
              <h2>Latest Campus Listings</h2>
              <p>Give a new life to pre-loved student essentials on Ecoloop AI!</p>
            </div>
            <Link to="/browse" className="crh-link-gold">View All <ArrowRight size={15} /></Link>
          </div>

          <div className="crh-browse-layout" style={{ gridTemplateColumns: '1fr' }}>
            {loadingItems ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '32px 0', color: 'var(--clr-text-muted)' }}>
                <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                Loading latest marketplace listings...
              </div>
            ) : recentItems.length === 0 ? (
              <div style={{
                background: 'var(--clr-surface)',
                border: '1px solid var(--clr-border)',
                borderRadius: 16,
                padding: '36px 24px',
                textAlign: 'center',
              }}>
                <p style={{ color: 'var(--clr-text-muted)', marginBottom: 14 }}>
                  No active student listings yet. Be the first to post an item on Ecoloop AI!
                </p>
                <Link to="/upload" className="btn btn-primary btn-sm">
                  <Upload size={14} /> List an Item
                </Link>
              </div>
            ) : (
              <div className="crh-items-grid">
                {recentItems.map(item => {
                  const wishlisted = isWishlisted(item._id);
                  return (
                    <div key={item._id} className="crh-item-card">
                      <Link to={`/items/${item._id}`} className="crh-item-img">
                        {item.imageURL ? (
                          <img src={item.imageURL} alt={item.title} loading="lazy" />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem' }}>
                            📦
                          </div>
                        )}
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
                          <Link
                            to={`/items/${item._id}`}
                            className="crh-btn-gold-sm"
                            style={{ textAlign: 'center', textDecoration: 'none' }}
                          >
                            {item.price === 0 ? 'View & Request' : 'View Item'}
                          </Link>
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
            )}
          </div>
        </div>
      </section>

      {/* ══════════════════════ HOW ECOLOOP AI WORKS ══════════════════════ */}
      <section className="crh-section" id="how-it-works">
        <div className="container">
          <div className="crh-section-head">
            <div>
              <h2>How Ecoloop AI Works</h2>
              <p>Three simple steps to buy, sell, donate, or exchange on campus</p>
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
                desc: 'Post textbooks, lab coats, electronics, or dorm essentials in seconds with a price, exchange option, or free donation.',
              },
              {
                step: '02',
                icon: <Search size={24} color="#0b0f19" />,
                title: 'Browse or Ask Eco Chat',
                desc: 'Search verified student listings or ask our AI assistant to recommend available items that fit your budget.',
              },
              {
                step: '03',
                icon: <Handshake size={24} color="#0b0f19" />,
                title: 'Request & Exchange Safely',
                desc: 'Send a purchase or reserve request, coordinate a campus meetup, and give every item a second life.',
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

      {/* ══════════════════════ PROJECT & TEAM INFORMATION ══════════════════════ */}
      <section className="crh-section" id="team-info">
        <div className="container">
          <div className="crh-section-head">
            <div>
              <h2>Project & Team Information</h2>
              <p>Ecoloop AI — Reuse. Recycle. Reimagine.</p>
            </div>
          </div>

          <div style={{
            background: 'var(--clr-surface)',
            border: '1px solid var(--clr-border)',
            borderRadius: 18,
            padding: '28px',
            display: 'grid',
            gap: '24px',
          }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
            }}>
              <div style={{ padding: 16, borderRadius: 12, background: 'var(--clr-bg)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24', fontWeight: 700, fontSize: '0.82rem', marginBottom: 6 }}>
                  <GraduationCap size={16} /> INSTITUTION
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--clr-text)' }}>
                  Guru Nanak Dev Engineering College, Bidar
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--clr-text-muted)', marginTop: 4 }}>
                  Department of Computer Science and Engineering
                </div>
              </div>

              <div style={{ padding: 16, borderRadius: 12, background: 'var(--clr-bg)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24', fontWeight: 700, fontSize: '0.82rem', marginBottom: 6 }}>
                  <Users size={16} /> TEAM NAME
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--clr-text)' }}>
                  RageCoders
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--clr-text-muted)', marginTop: 4 }}>
                  Project: Ecoloop AI
                </div>
              </div>

              <div style={{ padding: 16, borderRadius: 12, background: 'var(--clr-bg)', border: '1px solid var(--clr-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#fbbf24', fontWeight: 700, fontSize: '0.82rem', marginBottom: 6 }}>
                  <Award size={16} /> PROJECT GUIDE
                </div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--clr-text)' }}>
                  Prof. John Wesely
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--clr-text-muted)', marginTop: 4 }}>
                  Department of Computer Science and Engineering
                </div>
              </div>
            </div>

            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12, color: 'var(--clr-text)' }}>
                Team RageCoders — Members & USNs
              </h3>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '12px',
              }}>
                {TEAM_MEMBERS.map((member) => (
                  <div
                    key={member.role}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 12,
                      background: 'var(--clr-bg)',
                      border: '1px solid var(--clr-border)',
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#fbbf24', marginBottom: 4 }}>
                      {member.role}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--clr-text)' }}>
                      {member.name}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)', marginTop: 2 }}>
                      USN: {member.usn}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
