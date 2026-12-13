import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, CheckCircle, Package, Loader2, Plus, ExternalLink, ShieldAlert } from 'lucide-react';
import { itemsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_BADGE = {
  available: { cls: 'badge-green',  label: 'Available'  },
  sold:      { cls: 'badge-blue',   label: 'Sold'        },
  donated:   { cls: 'badge-yellow', label: 'Donated'     },
  exchanged: { cls: 'badge-yellow', label: 'Exchanged'   },
  removed:   { cls: 'badge-red',    label: 'Removed'     },
};

export default function MyListings() {
  const { user, loginAsDemo } = useAuth();
  const [items,         setItems]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [deletingId,    setDeletingId]    = useState(null);
  const [updatingId,    setUpdatingId]    = useState(null);
  const [notification,  setNotification]  = useState('');

  const notify = (msg) => { setNotification(msg); setTimeout(() => setNotification(''), 3500); };

  useEffect(() => {
    const fetchMyListings = async () => {
      if (!user) return;
      setLoading(true);
      try {
        const res = await itemsAPI.getMyListings();
        setItems(res.data.data || []);
      } catch (err) {
        console.warn('Error fetching listings:', err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMyListings();
  }, [user]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    setDeletingId(id);
    try {
      await itemsAPI.delete(id);
      setItems(prev => prev.filter(i => i._id !== id));
      notify('✅ Listing deleted successfully.');
    } catch (err) {
      notify(`❌ Failed to delete: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  const handleStatusUpdate = async (id, status) => {
    setUpdatingId(id);
    try {
      const res = await itemsAPI.update(id, { status });
      setItems(prev => prev.map(i => i._id === id ? res.data.data : i));
      notify(`✅ Marked item as "${status}".`);
    } catch (err) {
      notify(`❌ Update failed: ${err.message}`);
    } finally {
      setUpdatingId(null);
    }
  };

  if (!user) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '80vh', textAlign: 'center' }}>
        <div className="container" style={{ maxWidth: '480px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📋</div>
          <h2>Authentication Required</h2>
          <p style={{ marginTop: '8px', color: 'var(--clr-text-muted)' }}>
            Please sign in to view and manage your marketplace listings.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
            <Link to="/login" className="btn btn-primary">Sign In</Link>
            <button onClick={() => loginAsDemo('student')} className="btn btn-secondary">
              ⚡ Quick Demo Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '2rem', marginBottom: '4px' }}>My Listings</h1>
            <p style={{ color: 'var(--clr-text-muted)' }}>Manage the items you have listed on Campus Reuse Hub.</p>
          </div>
          <Link to="/upload" className="btn btn-primary" id="add-new-listing-btn">
            <Plus size={16} /> Add New Listing
          </Link>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div style={{ marginBottom: '16px', padding: '12px 16px', background: notification.startsWith('✅') ? '#f0fdf4' : '#fef2f2', border: `1px solid ${notification.startsWith('✅') ? '#bbf7d0' : '#fecaca'}`, borderRadius: '10px', fontSize: '0.88rem', color: notification.startsWith('✅') ? '#166534' : '#dc2626' }}>
            {notification}
          </div>
        )}

        {/* Listing Cards */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px', gap: '12px', color: 'var(--clr-text-muted)' }}>
            <Loader2 size={22} style={{ animation: 'spin 1s linear infinite' }} />
            Loading your listings…
          </div>
        ) : items.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 20px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📦</div>
            <h3 style={{ marginBottom: '8px' }}>No items listed yet</h3>
            <p style={{ color: 'var(--clr-text-muted)' }}>Have textbooks, calculators, or lab coats you don't need? List them now!</p>
            <Link to="/upload" className="btn btn-primary" style={{ marginTop: '20px', display: 'inline-flex' }}>
              <Plus size={16} /> List Your First Item
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {items.map(item => {
              const badge = STATUS_BADGE[item.status] || STATUS_BADGE.available;
              const isBusy = deletingId === item._id || updatingId === item._id;
              return (
                <div key={item._id} className="card" style={{ padding: '16px 20px', display: 'flex', gap: '18px', alignItems: 'center', opacity: isBusy ? 0.7 : 1, transition: 'opacity 0.2s', flexWrap: 'wrap' }}>
                  {/* Thumbnail */}
                  <div style={{ width: 80, height: 60, borderRadius: '10px', overflow: 'hidden', flexShrink: 0, background: 'var(--clr-surface-2)' }}>
                    {item.imageURL
                      ? <img src={item.imageURL} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem' }}>📦</div>
                    }
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>
                      <Link to={`/items/${item._id}`} style={{ color: 'var(--clr-text)', textDecoration: 'none' }}>
                        {item.title}
                      </Link>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <span>{item.category}</span>
                      <span>·</span>
                      <span>{item.condition}</span>
                      <span>·</span>
                      <span style={{ color: item.listingType === 'donate' ? '#22c55e' : 'var(--clr-primary)', fontWeight: 600 }}>
                        {item.listingType === 'donate' ? 'Free' : `₹${Number(item.price).toLocaleString('en-IN')}`}
                      </span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <span className={`badge ${badge.cls}`}>{badge.label}</span>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', flexShrink: 0, alignItems: 'center' }}>
                    <Link to={`/items/${item._id}`} className="btn btn-secondary btn-sm" title="View details">
                      <ExternalLink size={14} />
                    </Link>

                    {item.status === 'available' && (
                      <button
                        className="btn btn-sm"
                        style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', whiteSpace: 'nowrap' }}
                        onClick={() => handleStatusUpdate(item._id, item.listingType === 'sell' ? 'sold' : item.listingType === 'donate' ? 'donated' : 'exchanged')}
                        disabled={isBusy}
                        title="Mark as completed"
                      >
                        {updatingId === item._id
                          ? <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                          : <><CheckCircle size={14} /> Mark as Sold/Given</>
                        }
                      </button>
                    )}

                    <button
                      className="btn btn-sm"
                      style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}
                      onClick={() => handleDelete(item._id)}
                      disabled={isBusy}
                      title="Delete listing"
                    >
                      {deletingId === item._id
                        ? <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                        : <Trash2 size={14} />
                      }
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
