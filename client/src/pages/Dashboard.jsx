import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingBag, MessageSquare,
  Heart, Leaf, CheckCircle2, XCircle, Send, Recycle, Trees
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { itemsAPI } from '../services/api';

const TABS = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'orders', label: 'My Orders', icon: ShoppingBag },
  { key: 'requests', label: 'Purchase Requests', icon: Package },
  { key: 'messages', label: 'Messages', icon: MessageSquare },
  { key: 'wishlist', label: 'Wishlist', icon: Heart },
  { key: 'sustainability', label: 'Sustainability', icon: Leaf },
];

export default function Dashboard() {
  const { user, loginAsDemo } = useAuth();
  const {
    items, wishlist, toggleWishlist, requests, updateRequestStatus,
    orders, updateOrderStatus, messages, sendMessage, sustainabilityStats,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const [myItems, setMyItems] = useState([]);
  const [chatText, setChatText] = useState('');
  const [activeChatItemId, setActiveChatItemId] = useState('1');

  useEffect(() => {
    if (!user) return;
    itemsAPI.getMyListings()
      .then(res => setMyItems(res.data?.data || []))
      .catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '80vh', textAlign: 'center' }}>
        <div className="container" style={{ maxWidth: '480px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔐</div>
          <h2>Authentication Required</h2>
          <p style={{ marginTop: '8px', color: 'var(--clr-text-muted)' }}>
            Please sign in to access your student dashboard, orders, messages, and wishlist.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
            <Link to="/login" className="btn btn-primary">Sign In</Link>
            <button onClick={() => loginAsDemo('student')} className="btn btn-secondary">
              Quick Demo Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  const wishlistItems = items.filter(i => wishlist.includes(i._id));
  const currentChatMessages = messages[activeChatItemId] || [];

  return (
    <main style={{ paddingTop: '96px', paddingBottom: '60px', minHeight: '100vh' }}>
      <div className="container" style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '24px', alignItems: 'start' }}>
        {/* Left Sidebar */}
        <aside style={{
          background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
          borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 6,
        }}>
          {TABS.map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setSearchParams({ tab: t.key })}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '10px 12px', borderRadius: 10, border: 'none',
                  background: isActive ? 'var(--clr-primary)' : 'transparent',
                  color: isActive ? '#0b0e14' : 'var(--clr-text)',
                  fontWeight: isActive ? 700 : 500, fontSize: '0.88rem',
                  cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left',
                }}
              >
                <Icon size={17} /> {t.label}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <section style={{
          background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
          borderRadius: 16, padding: 24,
        }}>
          {activeTab === 'overview' && (
            <div>
              <h2 style={{ marginBottom: 6 }}>Welcome back, {user.name?.split(' ')[0]}!</h2>
              <p style={{ color: 'var(--clr-text-muted)', marginBottom: 20 }}>
                Let’s make our campus greener together.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--clr-primary)' }}>{myItems.length || 2}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>My Listings</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--clr-secondary)' }}>{orders.length}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>Active & Completed Orders</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ef4444' }}>{wishlistItems.length}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>Wishlist Items</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/browse" className="btn btn-primary">Find Items</Link>
                <button onClick={() => setSearchParams({ tab: 'requests' })} className="btn btn-secondary">
                  View Purchase Requests ({requests.filter(r => r.status === 'pending').length})
                </button>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>Order Management</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {orders.map(ord => (
                  <div key={ord.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: 14, padding: 14, borderRadius: 12,
                    background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <img src={ord.itemImage} alt={ord.itemTitle} style={{ width: 54, height: 54, borderRadius: 8, objectFit: 'cover' }} />
                      <div>
                        <div style={{ fontWeight: 700 }}>{ord.itemTitle}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                          Seller: {ord.sellerName} • Meetup: {ord.meetupLocation}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{
                        padding: '4px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                        background: ord.status === 'completed' ? 'rgba(16,185,129,0.18)' : 'rgba(251,191,36,0.18)',
                        color: ord.status === 'completed' ? '#10b981' : '#fbbf24',
                      }}>
                        {ord.status.toUpperCase()}
                      </span>
                      {ord.status !== 'completed' && (
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'completed')}
                          className="btn btn-primary btn-sm"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'requests' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>Purchase Requests</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {requests.map(req => (
                  <div key={req.id} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: 14, padding: 14, borderRadius: 12,
                    background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                  }}>
                    <div>
                      <div style={{ fontWeight: 700 }}>{req.itemTitle}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                        From: {req.buyerName} • “{req.note}”
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {req.status === 'pending' ? (
                        <>
                          <button onClick={() => updateRequestStatus(req.id, 'accepted')} className="btn btn-primary btn-sm">
                            <CheckCircle2 size={14} /> Accept
                          </button>
                          <button onClick={() => updateRequestStatus(req.id, 'rejected')} className="btn btn-secondary btn-sm">
                            <XCircle size={14} /> Reject
                          </button>
                        </>
                      ) : (
                        <span style={{
                          padding: '4px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                          background: req.status === 'accepted' ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                          color: req.status === 'accepted' ? '#10b981' : '#ef4444',
                        }}>
                          {req.status.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div>
              <h2 style={{ marginBottom: 14 }}>Buyer–Seller Chat</h2>
              <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                {items.slice(0, 3).map(i => (
                  <button
                    key={i._id}
                    onClick={() => setActiveChatItemId(i._id)}
                    style={{
                      padding: '6px 12px', borderRadius: 8, border: '1px solid var(--clr-border)',
                      background: activeChatItemId === i._id ? 'var(--clr-primary)' : 'var(--clr-surface-2)',
                      color: activeChatItemId === i._id ? '#0b0e14' : 'var(--clr-text)',
                      fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer',
                    }}
                  >
                    {i.title.slice(0, 24)}…
                  </button>
                ))}
              </div>
              <div style={{
                background: 'var(--clr-bg)', border: '1px solid var(--clr-border)',
                borderRadius: 12, padding: 14, minHeight: 200, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12,
              }}>
                {currentChatMessages.length === 0 ? (
                  <div style={{ color: 'var(--clr-text-muted)', fontSize: '0.85rem' }}>No messages yet. Start a conversation!</div>
                ) : (
                  currentChatMessages.map(m => (
                    <div key={m.id} style={{
                      alignSelf: m.isMine ? 'flex-end' : 'flex-start',
                      background: m.isMine ? 'var(--clr-primary)' : 'var(--clr-surface-2)',
                      color: m.isMine ? '#0b0e14' : 'var(--clr-text)',
                      padding: '8px 12px', borderRadius: 10, maxWidth: '75%', fontSize: '0.86rem',
                    }}>
                      <div style={{ fontWeight: 600 }}>{m.text}</div>
                      <div style={{ fontSize: '0.68rem', opacity: 0.75, marginTop: 2 }}>{m.sender} • {m.time}</div>
                    </div>
                  ))
                )}
              </div>
              <form
                onSubmit={(e) => { e.preventDefault(); sendMessage(activeChatItemId, chatText); setChatText(''); }}
                style={{ display: 'flex', gap: 8 }}
              >
                <input
                  type="text"
                  placeholder="Write a message to the seller..."
                  value={chatText}
                  onChange={e => setChatText(e.target.value)}
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: 10,
                    background: 'var(--clr-bg)', border: '1px solid var(--clr-border)', color: 'var(--clr-text)',
                  }}
                />
                <button type="submit" className="btn btn-primary">
                  <Send size={15} /> Send
                </button>
              </form>
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>Saved Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <p style={{ color: 'var(--clr-text-muted)' }}>No saved items yet. Click the heart icon on any item!</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                  {wishlistItems.map(item => (
                    <div key={item._id} style={{
                      background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                      borderRadius: 12, overflow: 'hidden', padding: 12,
                    }}>
                      <img src={item.imageURL} alt={item.title} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 4 }}>{item.title}</div>
                      <div style={{ color: 'var(--clr-primary)', fontWeight: 700, marginBottom: 8 }}>
                        {item.price === 0 ? 'Free' : `₹${item.price}`}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link to={`/items/${item._id}`} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>View</Link>
                        <button onClick={() => toggleWishlist(item._id)} className="btn btn-secondary btn-sm">Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'sustainability' && (
            <div>
              <h2 style={{ marginBottom: 8 }}>Sustainability Tracker</h2>
              <p style={{ color: 'var(--clr-text-muted)', marginBottom: 20 }}>
                Estimated campus waste reduction from reused and donated items.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <Recycle size={24} color="#10b981" />
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 8 }}>{sustainabilityStats.itemsReused}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)' }}>Total Items Reused</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <Trees size={24} color="#10b981" />
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 8 }}>{sustainabilityStats.co2SavedKg} kg</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)' }}>Estimated CO₂ Saved</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <Leaf size={24} color="#fbbf24" />
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 8 }}>{sustainabilityStats.wasteReducedKg} kg</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)' }}>Landfill Waste Prevented</div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
