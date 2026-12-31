import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Tag, Star, Layers, Clock, Loader2, AlertTriangle, ShieldCheck, Flag, CheckCircle, ShoppingBag } from 'lucide-react';
import { itemsAPI, reportsAPI } from '../services/api';
import { SAMPLE_ITEMS } from '../data/sampleData';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

const TYPE_BADGE = {
  sell:     { label: 'For Sale',  cls: 'badge-blue'   },
  donate:   { label: 'Free / Donate', cls: 'badge-green'  },
  exchange: { label: 'Exchange',  cls: 'badge-yellow' },
};

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { sendPurchaseRequest, orders } = useApp();
  const navigate = useNavigate();

  const [item,          setItem]          = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState('');
  const [isSampleItem,  setIsSampleItem]  = useState(false);
  const [purchased,     setPurchased]     = useState(false);
  const [requestNote,   setRequestNote]   = useState('');
  const [requestError,  setRequestError]  = useState('');
  const [requestSuccess, setRequestSuccess] = useState('');
  const [requesting,    setRequesting]    = useState(false);

  // Report Modal State
  const [reportOpen,    setReportOpen]    = useState(false);
  const [reportReason,  setReportReason]  = useState('Inappropriate content');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  useEffect(() => {
    setPurchased(false);
    setRequestError('');
    setRequestSuccess('');
    setIsSampleItem(false);
    const fetchItem = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await itemsAPI.getById(id);
        if (res.data?.data) {
          setItem(res.data.data);
        } else {
          const fallback = SAMPLE_ITEMS.find((i) => String(i._id) === String(id));
          if (fallback) {
            setItem(fallback);
            setIsSampleItem(true);
          } else {
            setError('Item not found or has been removed.');
          }
        }
      } catch (err) {
        const fallback = SAMPLE_ITEMS.find((i) => String(i._id) === String(id));
        if (fallback) {
          setItem(fallback);
          setIsSampleItem(true);
        } else {
          setError(err.message || 'Item not found or has been removed.');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportSending(true);
    try {
      await reportsAPI.submit({
        itemId: item._id,
        reason: reportReason,
        details: reportDetails,
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportOpen(false);
        setReportSuccess(false);
        setReportDetails('');
      }, 2000);
    } catch (err) {
      alert(err.message || 'Report submitted.');
      setReportOpen(false);
    } finally {
      setReportSending(false);
    }
  };

  if (loading) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--clr-text-muted)' }}>
          <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
          Loading item details…
        </div>
      </main>
    );
  }

  if (error || !item) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', maxWidth: '440px', padding: '20px' }}>
          <AlertTriangle size={48} color="#ef4444" style={{ margin: '0 auto 16px' }} />
          <h2 style={{ marginBottom: '8px' }}>Item Not Found</h2>
          <p style={{ color: 'var(--clr-text-muted)' }}>This item may have been purchased or removed by the seller.</p>
          <Link to="/browse" className="btn btn-primary" style={{ marginTop: '20px', display: 'inline-flex' }}>
            Back to Marketplace
          </Link>
        </div>
      </main>
    );
  }

  const badge  = TYPE_BADGE[item.listingType] || TYPE_BADGE.sell;
  const isFree = item.listingType === 'donate' || item.price === 0;
  const hasActiveRequest = Boolean(
    user &&
      orders?.some(
        (o) =>
          String(o.itemId) === String(item._id) &&
          (o.status === 'requested' || o.status === 'accepted')
      )
  );

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm">
        <Link to="/browse" className="btn btn-secondary btn-sm" style={{ marginBottom: '24px', display: 'inline-flex' }}>
          <ArrowLeft size={15} /> Back to Browse
        </Link>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '40px', alignItems: 'start' }}>
          {/* Image */}
          <div>
            <div style={{ borderRadius: '20px', overflow: 'hidden', background: 'var(--clr-surface-2)', aspectRatio: '4/3', boxShadow: 'var(--shadow-md)' }}>
              {item.imageURL ? (
                <img src={item.imageURL} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem' }}>📦</div>
              )}
            </div>
          </div>

          {/* Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${badge.cls}`} style={{ marginBottom: '10px' }}>{badge.label}</span>
                <button
                  onClick={() => setReportOpen(true)}
                  style={{ background: 'none', border: 'none', color: 'var(--clr-text-light)', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <Flag size={13} /> Report Listing
                </button>
              </div>

              <h1 style={{ fontSize: '1.8rem', marginBottom: '8px', lineHeight: 1.3 }}>{item.title}</h1>
              <div style={{ fontSize: '2.2rem', fontWeight: 800, color: isFree ? '#22c55e' : 'var(--clr-primary)', fontFamily: 'var(--font-heading)' }}>
                {isFree ? 'Free' : `₹${Number(item.price).toLocaleString('en-IN')}`}
              </div>
            </div>

            {/* Meta tags */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px', background: 'var(--clr-surface-2)', borderRadius: '12px' }}>
              {[
                { icon: <Tag size={15} />,    label: 'Category',   val: item.category },
                { icon: <Star size={15} />,   label: 'Condition',  val: item.condition },
                { icon: <Layers size={15} />, label: 'Listing Type', val: item.listingType },
                { icon: <Clock size={15} />,  label: 'Listed On',  val: new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
              ].map(m => (
                <div key={m.label} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                  <span style={{ color: 'var(--clr-primary)', display: 'flex', width: '16px' }}>{m.icon}</span>
                  <span style={{ color: 'var(--clr-text-muted)', minWidth: '90px', fontSize: '0.85rem' }}>{m.label}</span>
                  <span style={{ fontWeight: 600, color: 'var(--clr-text)', textTransform: 'capitalize' }}>{m.val}</span>
                </div>
              ))}
            </div>

            {/* Description */}
            <div>
              <h3 style={{ fontSize: '1rem', marginBottom: '8px' }}>Description</h3>
              <p style={{ lineHeight: 1.8, fontSize: '0.95rem', color: 'var(--clr-text)' }}>{item.description}</p>
            </div>

            {/* Seller Contact Card */}
            <div className="card" style={{ padding: '20px', background: 'var(--clr-primary-pale)', border: '1.5px solid var(--clr-border)' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--clr-primary)', marginBottom: '12px' }}>
                Seller Information
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--clr-primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.1rem', flexShrink: 0 }}>
                  {item.sellerName?.[0]?.toUpperCase() || 'S'}
                </div>
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--clr-text)' }}>{item.sellerName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={13} color="var(--clr-primary)" /> Verified College Student
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {user?.uid === item.sellerUID ? (
                  <Link to="/my-listings" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                    Manage Your Listing
                  </Link>
                ) : (
                  <>
                    <textarea
                      className="form-textarea"
                      rows={2}
                      placeholder="Optional note to seller (e.g., preferred campus meetup spot & time)..."
                      value={requestNote}
                      onChange={e => setRequestNote(e.target.value)}
                      style={{ fontSize: '0.85rem' }}
                    />
                    {requestError && (
                      <div style={{ color: '#dc2626', fontSize: '0.82rem' }}>⚠️ {requestError}</div>
                    )}
                    {requestSuccess && (
                      <div style={{ color: '#15803d', fontSize: '0.82rem' }}>✅ {requestSuccess}</div>
                    )}
                    {isSampleItem && (
                      <div style={{ color: '#b45309', fontSize: '0.82rem' }}>
                        ⚠️ This preview listing is unavailable because the live server could not be reached. Please refresh once the backend is connected.
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ width: '100%', justifyContent: 'center' }}
                      id="buy-now-btn"
                      disabled={purchased || hasActiveRequest || requesting || isSampleItem || item.status !== 'available'}
                      onClick={async () => {
                        if (!user) {
                          navigate('/login');
                          return;
                        }
                        if (isSampleItem) {
                          setRequestError('This preview listing is not connected to the live database.');
                          return;
                        }
                        if (hasActiveRequest) {
                          setRequestError('You already have an active request for this item. Check your Dashboard for updates.');
                          return;
                        }
                        setRequestError('');
                        setRequestSuccess('');
                        setRequesting(true);
                        try {
                          await sendPurchaseRequest(item, requestNote);
                          setPurchased(true);
                          setRequestSuccess('Request sent! The seller can now view it in Dashboard → Seller Requests.');
                          setRequestNote('');
                        } catch (err) {
                          setRequestError(err.message || 'Could not send request. Please try again.');
                        } finally {
                          setRequesting(false);
                        }
                      }}
                    >
                      {purchased || hasActiveRequest ? (
                        <>
                          <CheckCircle size={16} /> Request Sent to Seller!
                        </>
                      ) : requesting ? (
                        'Sending Request...'
                      ) : item.status !== 'available' ? (
                        `Item ${item.status}`
                      ) : (
                        <>
                          <ShoppingBag size={16} /> {isFree ? 'Reserve / Request Item' : 'Buy / Request Item'}
                        </>
                      )}
                    </button>
                  </>
                )}

                {user && (
                  <a
                    href={`mailto:${item.sellerEmail}?subject=Interested in "${encodeURIComponent(item.title)}" on Ecoloop AI&body=Hi ${encodeURIComponent(item.sellerName)},%0D%0A%0D%0AI saw your listing for "${encodeURIComponent(item.title)}" on Ecoloop AI.%0D%0AI would like to arrange a safe campus meetup.%0D%0A%0D%0AThank you!`}
                    className="btn btn-secondary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    id="contact-seller-btn"
                  >
                    <Mail size={16} /> Contact Seller via Email
                  </a>
                )}
              </div>
            </div>

            {/* Campus Meeting Safety Tip */}
            <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '12px 16px', fontSize: '0.82rem', color: '#92400e' }}>
              💡 <strong>Safety tip:</strong> Meet in popular public spots on campus such as the library lobby, college canteen, or department reading hall.
            </div>
          </div>
        </div>

        {/* Report Listing Modal */}
        {reportOpen && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
            <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '24px' }}>
              {reportSuccess ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <CheckCircle size={40} color="#22c55e" style={{ margin: '0 auto 12px' }} />
                  <h3>Report Submitted</h3>
                  <p style={{ color: 'var(--clr-text-muted)', marginTop: '6px' }}>Thank you for keeping our campus community safe.</p>
                </div>
              ) : (
                <form onSubmit={handleReportSubmit}>
                  <h3 style={{ marginBottom: '8px' }}>Report Listing</h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--clr-text-muted)', marginBottom: '16px' }}>
                    Our student moderation team reviews every report.
                  </p>

                  <div className="form-group" style={{ marginBottom: '12px' }}>
                    <label className="form-label">Reason</label>
                    <select className="form-select" value={reportReason} onChange={e => setReportReason(e.target.value)}>
                      <option>Inappropriate content</option>
                      <option>Wrong category</option>
                      <option>Spam or duplicate</option>
                      <option>Misleading information</option>
                      <option>Prohibited item</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: '20px' }}>
                    <label className="form-label">Additional Details (Optional)</label>
                    <textarea
                      className="form-textarea"
                      rows={3}
                      placeholder="Explain what is wrong with this listing…"
                      value={reportDetails}
                      onChange={e => setReportDetails(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setReportOpen(false)}>Cancel</button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={reportSending}>
                      {reportSending ? 'Submitting…' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
