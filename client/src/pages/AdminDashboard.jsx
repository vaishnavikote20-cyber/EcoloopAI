import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Package, AlertTriangle, CheckCircle, Trash2,
  Eye, ShieldCheck, RefreshCw, ShoppingBag, Ban
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { adminAPI, itemsAPI, reportsAPI } from '../services/api';

export default function AdminDashboard() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('listings');
  const [analytics, setAnalytics] = useState(null);
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [analyticsRes, itemsRes, usersRes, ordersRes, reportsRes] = await Promise.all([
        adminAPI.getAnalytics(),
        adminAPI.getItems(),
        adminAPI.getUsers(),
        adminAPI.getOrders(),
        reportsAPI.getAll(),
      ]);
      setAnalytics(analyticsRes.data?.data || null);
      setItems(itemsRes.data?.data || []);
      setUsers(usersRes.data?.data || []);
      setOrders(ordersRes.data?.data || []);
      setReports(reportsRes.data?.data || []);
    } catch (err) {
      showNotice(`❌ Failed to load admin data: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  const handleRemoveItem = async (id) => {
    if (!window.confirm('Admin action: Permanently remove this listing?')) return;
    try {
      await itemsAPI.delete(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
      showNotice('✅ Listing removed by administrator.');
    } catch (err) {
      showNotice(`❌ Failed to remove: ${err.message}`);
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    const nextStatus = targetUser.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await adminAPI.updateUserStatus(targetUser._id, nextStatus);
      const updated = res.data?.data;
      setUsers((prev) => prev.map((u) => (u._id === targetUser._id ? updated : u)));
      showNotice(`✅ Account ${nextStatus === 'suspended' ? 'suspended' : 'activated'}.`);
    } catch (err) {
      showNotice(`❌ Action failed: ${err.message}`);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    try {
      await reportsAPI.resolve(reportId, { status });
      setReports((prev) => prev.map((r) => (r._id === reportId ? { ...r, status } : r)));
      showNotice(`✅ Report marked as ${status}.`);
    } catch (err) {
      showNotice(`❌ Action failed: ${err.message}`);
    }
  };

  const statCards = [
    { label: 'Total Students', val: analytics?.totalStudents ?? users.filter((u) => u.role === 'student').length, color: '#3b82f6' },
    { label: 'Total Listings', val: analytics?.totalListings ?? items.length, color: '#fbbf24' },
    { label: 'Active Listings', val: analytics?.activeListings ?? items.filter((i) => i.status === 'available').length, color: '#22c55e' },
    { label: 'Completed Purchases', val: analytics?.completedPurchases ?? orders.filter((o) => o.status === 'completed').length, color: '#10b981' },
    {
      label: 'Donations & Exchanges',
      val: (analytics?.donatedListings ?? 0) + (analytics?.exchangedListings ?? 0),
      color: '#a855f7',
    },
    { label: 'Pending Reports', val: analytics?.pendingReports ?? reports.filter((r) => r.status === 'pending').length, color: '#ef4444' },
  ];

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fee2e2', color: '#dc2626', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '8px' }}>
              <ShieldCheck size={14} /> Ecoloop AI Administrator Portal
            </div>
            <h1 style={{ fontSize: '2rem', marginBottom: '4px' }}>Admin Dashboard</h1>
            <p style={{ color: 'var(--clr-text-muted)' }}>
              Platform analytics, student accounts, marketplace listings, purchases, and safety reports.
            </p>
          </div>

          <button onClick={loadData} className="btn btn-outline btn-sm" disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>

        {/* Notice Toast */}
        {notice && (
          <div style={{
            marginBottom: '20px', padding: '12px 16px',
            background: notice.startsWith('✅') ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${notice.startsWith('✅') ? '#bbf7d0' : '#fecaca'}`,
            borderRadius: '10px', fontSize: '0.88rem',
            color: notice.startsWith('✅') ? '#166534' : '#dc2626',
          }}>
            {notice}
          </div>
        )}

        {/* Analytics Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px', marginBottom: '28px' }}>
          {statCards.map((c) => (
            <div key={c.label} className="card" style={{ padding: '16px' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: c.color }}>{c.val}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)', marginTop: 2 }}>{c.label}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {[
            { id: 'listings', label: `Marketplace (${items.length})`, icon: <Package size={15} /> },
            { id: 'students', label: `Students (${users.length})`, icon: <Users size={15} /> },
            { id: 'orders', label: `Purchases (${orders.length})`, icon: <ShoppingBag size={15} /> },
            { id: 'reports', label: `Reports (${reports.length})`, icon: <AlertTriangle size={15} /> },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`btn btn-sm ${activeTab === t.id ? 'btn-primary' : 'btn-secondary'}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Marketplace Tab */}
        {activeTab === 'listings' && (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--clr-border)', textAlign: 'left', color: 'var(--clr-text-muted)' }}>
                  <th style={{ padding: '12px' }}>Product</th>
                  <th style={{ padding: '12px' }}>Seller</th>
                  <th style={{ padding: '12px' }}>Buyer / Recipient</th>
                  <th style={{ padding: '12px' }}>Category</th>
                  <th style={{ padding: '12px' }}>Type</th>
                  <th style={{ padding: '12px' }}>Price</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const matchedOrder = orders.find(
                    (o) => String(o.itemId) === String(item._id) && o.status !== 'cancelled'
                  );
                  return (
                    <tr key={item._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{item.title}</td>
                      <td style={{ padding: '12px' }}>
                        <div>{item.sellerName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{item.sellerEmail}</div>
                      </td>
                      <td style={{ padding: '12px' }}>
                        {matchedOrder ? (
                          <>
                            <div style={{ fontWeight: 600 }}>{matchedOrder.buyerName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>
                              {matchedOrder.buyerEmail} ({matchedOrder.status})
                            </div>
                          </>
                        ) : (
                          <span style={{ color: 'var(--clr-text-muted)', fontSize: '0.82rem' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '12px' }}>{item.category}</td>
                      <td style={{ padding: '12px', textTransform: 'capitalize' }}>{item.listingType}</td>
                      <td style={{ padding: '12px' }}>{item.price === 0 ? 'Free' : `₹${item.price}`}</td>
                      <td style={{ padding: '12px', textTransform: 'capitalize' }}>{item.status}</td>
                      <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                        <Link to={`/items/${item._id}`} className="btn btn-secondary btn-sm" title="View">
                          <Eye size={14} />
                        </Link>
                        <button onClick={() => handleRemoveItem(item._id)} className="btn btn-secondary btn-sm" style={{ color: '#ef4444' }} title="Remove">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: 'var(--clr-text-muted)' }}>No listings found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--clr-border)', textAlign: 'left', color: 'var(--clr-text-muted)' }}>
                  <th style={{ padding: '12px' }}>Name</th>
                  <th style={{ padding: '12px' }}>Email</th>
                  <th style={{ padding: '12px' }}>Role</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Registered</th>
                  <th style={{ padding: '12px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{u.name}</td>
                    <td style={{ padding: '12px' }}>{u.email}</td>
                    <td style={{ padding: '12px', textTransform: 'capitalize' }}>{u.role}</td>
                    <td style={{ padding: '12px', textTransform: 'capitalize', color: u.status === 'suspended' ? '#ef4444' : '#22c55e', fontWeight: 600 }}>
                      {u.status || 'active'}
                    </td>
                    <td style={{ padding: '12px' }}>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                    <td style={{ padding: '12px' }}>
                      {u.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleUserStatus(u)}
                          className="btn btn-secondary btn-sm"
                          style={{ color: u.status === 'suspended' ? '#22c55e' : '#ef4444' }}
                        >
                          <Ban size={13} /> {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Purchases Tab */}
        {activeTab === 'orders' && (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--clr-border)', textAlign: 'left', color: 'var(--clr-text-muted)' }}>
                  <th style={{ padding: '12px' }}>Product</th>
                  <th style={{ padding: '12px' }}>Buyer</th>
                  <th style={{ padding: '12px' }}>Seller</th>
                  <th style={{ padding: '12px' }}>Type / Price</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{o.itemTitle}</td>
                    <td style={{ padding: '12px' }}>
                      <div>{o.buyerName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{o.buyerEmail}</div>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <div>{o.sellerName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{o.sellerEmail}</div>
                    </td>
                    <td style={{ padding: '12px', textTransform: 'capitalize' }}>
                      {o.listingType} • {o.price === 0 ? 'Free' : `₹${o.price}`}
                    </td>
                    <td style={{ padding: '12px', textTransform: 'capitalize', fontWeight: 600 }}>{o.status}</td>
                    <td style={{ padding: '12px' }}>{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: 'var(--clr-text-muted)' }}>No purchase or exchange records yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--clr-border)', textAlign: 'left', color: 'var(--clr-text-muted)' }}>
                  <th style={{ padding: '12px' }}>Reported Item</th>
                  <th style={{ padding: '12px' }}>Reason</th>
                  <th style={{ padding: '12px' }}>Details</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{r.itemId?.title || 'Removed Item'}</td>
                    <td style={{ padding: '12px' }}>{r.reason}</td>
                    <td style={{ padding: '12px' }}>{r.details || '—'}</td>
                    <td style={{ padding: '12px', textTransform: 'capitalize', fontWeight: 600 }}>{r.status}</td>
                    <td style={{ padding: '12px', display: 'flex', gap: '8px' }}>
                      {r.status === 'pending' && (
                        <>
                          <button onClick={() => handleResolveReport(r._id, 'resolved')} className="btn btn-primary btn-sm">
                            <CheckCircle size={13} /> Resolve
                          </button>
                          <button onClick={() => handleResolveReport(r._id, 'dismissed')} className="btn btn-secondary btn-sm">
                            Dismiss
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
                {reports.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: 'var(--clr-text-muted)' }}>No reports submitted.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
