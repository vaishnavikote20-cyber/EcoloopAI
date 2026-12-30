import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard, Package, ShoppingBag,
  Heart, Leaf, CheckCircle2, XCircle, Recycle, Trees, MailWarning
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { itemsAPI } from '../services/api';

const TABS = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'orders', label: 'My Purchases', icon: ShoppingBag },
  { key: 'requests', label: 'Seller Requests', icon: Package },
  { key: 'wishlist', label: 'Wishlist', icon: Heart },
  { key: 'sustainability', label: 'Sustainability', icon: Leaf },
];

export default function Dashboard() {
  const { user, resendVerification, refreshUser } = useAuth();
  const {
    wishlist, toggleWishlist, requests,
    orders, updateOrderStatus, sustainabilityStats,
  } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';
  const [myItems, setMyItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [verifyNote, setVerifyNote] = useState('');

  useEffect(() => {
    if (!user) return;
    itemsAPI.getMyListings()
      .then((res) => setMyItems(res.data?.data || []))
      .catch(() => {});
    itemsAPI.getAll({ limit: 50 })
      .then((res) => setAllItems(res.data?.data?.items || []))
      .catch(() => {});
  }, [user]);

  const wishlistItems = allItems.filter((i) => wishlist.includes(i._id));

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      setVerifyNote('Verification email sent! Please check your inbox.');
    } catch (err) {
      setVerifyNote(err.message || 'Could not send verification email.');
    }
  };

  const handleCheckVerified = async () => {
    const updated = await refreshUser();
    if (updated?.emailVerified) {
      setVerifyNote('Email verified!');
    } else {
      setVerifyNote('Email is not verified yet. Please click the link in your inbox.');
    }
  };

  return (
    <main style={{ paddingTop: '96px', paddingBottom: '60px', minHeight: '100vh' }}>
      <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px', alignItems: 'start' }}>
        {/* Left Sidebar */}
        <aside style={{
          background: 'var(--clr-surface)', border: '1px solid var(--clr-border)',
          borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', gap: 6,
          maxWidth: 280,
        }}>
          {TABS.map((t) => {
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
          borderRadius: 16, padding: 24, gridColumn: 'span 2',
        }}>
          {!user?.emailVerified && (
            <div style={{
              marginBottom: 20, padding: '12px 16px', borderRadius: 12,
              background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
                <MailWarning size={18} />
                <span>Please verify your email address ({user?.email}) to keep your account secure.</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={handleResendVerification} className="btn btn-sm btn-primary">
                  Resend Email
                </button>
                <button onClick={handleCheckVerified} className="btn btn-sm btn-secondary">
                  Refresh Status
                </button>
              </div>
              {verifyNote && <div style={{ width: '100%', fontSize: '0.8rem', fontWeight: 600 }}>{verifyNote}</div>}
            </div>
          )}

          {activeTab === 'overview' && (
            <div>
              <h2 style={{ marginBottom: 6 }}>Welcome back, {user?.name?.split(' ')[0]}!</h2>
              <p style={{ color: 'var(--clr-text-muted)', marginBottom: 20 }}>
                Manage your Ecoloop AI listings, purchases, and campus reuse impact.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14, marginBottom: 24 }}>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--clr-primary)' }}>{myItems.length}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>My Listings</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--clr-secondary)' }}>{orders.length}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>My Purchases & Requests</div>
                </div>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ef4444' }}>{wishlistItems.length}</div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--clr-text-muted)' }}>Wishlist Items</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/browse" className="btn btn-primary">Find Items</Link>
                <Link to="/upload" className="btn btn-secondary">List an Item</Link>
                <button onClick={() => setSearchParams({ tab: 'requests' })} className="btn btn-outline">
                  Incoming Requests ({requests.filter((r) => r.status === 'requested').length})
                </button>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>My Purchases & Requests</h2>
              {orders.length === 0 ? (
                <p style={{ color: 'var(--clr-text-muted)' }}>You have not requested or purchased any items yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {orders.map((ord) => (
                    <div key={ord._id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
                      gap: 14, padding: 14, borderRadius: 12,
                      background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {ord.itemImage && (
                          <img src={ord.itemImage} alt={ord.itemTitle} style={{ width: 54, height: 54, borderRadius: 8, objectFit: 'cover' }} />
                        )}
                        <div>
                          <div style={{ fontWeight: 700 }}>{ord.itemTitle}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                            Seller: {ord.sellerName} • {ord.price === 0 ? 'Free / Exchange' : `₹${ord.price}`} • Meetup: {ord.meetupLocation}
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
                        {ord.status === 'accepted' && (
                          <button
                            onClick={() => updateOrderStatus(ord._id, 'completed')}
                            className="btn btn-primary btn-sm"
                          >
                            Mark Completed
                          </button>
                        )}
                        {ord.status === 'requested' && (
                          <button
                            onClick={() => updateOrderStatus(ord._id, 'cancelled')}
                            className="btn btn-secondary btn-sm"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'requests' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>Incoming Requests for Your Listings</h2>
              {requests.length === 0 ? (
                <p style={{ color: 'var(--clr-text-muted)' }}>No incoming buyer requests yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {requests.map((req) => (
                    <div key={req._id} style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
                      gap: 14, padding: 14, borderRadius: 12,
                      background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                    }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{req.itemTitle}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                          From: {req.buyerName} ({req.buyerEmail}) • “{req.note}”
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {req.status === 'requested' ? (
                          <>
                            <button onClick={() => updateOrderStatus(req._id, 'accepted')} className="btn btn-primary btn-sm">
                              <CheckCircle2 size={14} /> Accept
                            </button>
                            <button onClick={() => updateOrderStatus(req._id, 'cancelled')} className="btn btn-secondary btn-sm">
                              <XCircle size={14} /> Decline
                            </button>
                          </>
                        ) : req.status === 'accepted' ? (
                          <button onClick={() => updateOrderStatus(req._id, 'completed')} className="btn btn-primary btn-sm">
                            <CheckCircle2 size={14} /> Complete Handoff
                          </button>
                        ) : (
                          <span style={{
                            padding: '4px 10px', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700,
                            background: req.status === 'completed' ? 'rgba(16,185,129,0.18)' : 'rgba(239,68,68,0.18)',
                            color: req.status === 'completed' ? '#10b981' : '#ef4444',
                          }}>
                            {req.status.toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              <h2 style={{ marginBottom: 16 }}>Saved Wishlist</h2>
              {wishlistItems.length === 0 ? (
                <p style={{ color: 'var(--clr-text-muted)' }}>No saved items yet. Click the heart icon on any item!</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
                  {wishlistItems.map((item) => (
                    <div key={item._id} style={{
                      background: 'var(--clr-surface-2)', border: '1px solid var(--clr-border)',
                      borderRadius: 12, overflow: 'hidden', padding: 12,
                    }}>
                      {item.imageURL && (
                        <img src={item.imageURL} alt={item.title} style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
                      )}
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
              <h2 style={{ marginBottom: 8 }}>Your Sustainability Impact</h2>
              <p style={{ color: 'var(--clr-text-muted)', marginBottom: 20 }}>
                Estimated waste reduction from your completed Ecoloop AI exchanges and purchases.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
                <div style={{ background: 'var(--clr-surface-2)', padding: 18, borderRadius: 12, border: '1px solid var(--clr-border)' }}>
                  <Recycle size={24} color="#10b981" />
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 8 }}>{sustainabilityStats.itemsReused}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)' }}>Items Reused</div>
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
