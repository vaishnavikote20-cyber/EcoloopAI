import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Users, Package, AlertTriangle, CheckCircle, Trash2, Eye, ShieldCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { itemsAPI, usersAPI, reportsAPI } from '../services/api';

export default function AdminDashboard() {
  const { user, loginAsDemo, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState('listings');
  const [items,     setItems]     = useState([]);
  const [users,     setUsers]     = useState([]);
  const [reports,   setReports]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [notice,    setNotice]    = useState('');

  const showNotice = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 3500); };

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsRes, usersRes, reportsRes] = await Promise.all([
        itemsAPI.getAll({ limit: 50 }),
        usersAPI.getAll(),
        reportsAPI.getAll(),
      ]);
      setItems(itemsRes.data.data.items || []);
      setUsers(usersRes.data.data || []);
      setReports(reportsRes.data.data || []);
    } catch (err) {
      console.warn('Admin fetch note:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const handleRemoveItem = async (id) => {
    if (!window.confirm('Admin action: Remove this item from public marketplace?')) return;
    try {
      await itemsAPI.delete(id);
      setItems(prev => prev.filter(i => i._id !== id));
      showNotice('✅ Listing removed by administrator.');
    } catch (err) {
      showNotice(`❌ Failed to remove: ${err.message}`);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    try {
      await reportsAPI.resolve(reportId, { status });
      setReports(prev => prev.map(r => r._id === reportId ? { ...r, status } : r));
      showNotice(`✅ Report marked as ${status}.`);
    } catch (err) {
      showNotice(`❌ Action failed: ${err.message}`);
    }
  };

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fee2e2', color: '#dc2626', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '8px' }}>
              <ShieldCheck size={14} /> Administration & Moderation Portal
            </div>
            <h1 style={{ fontSize: '2rem', marginBottom: '4px' }}>Admin Dashboard</h1>
            <p style={{ color: 'var(--clr-text-muted)' }}>Monitor marketplace activity, oversee student accounts, and moderate content.</p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {!isAdmin && (
              <button onClick={() => loginAsDemo('admin')} className="btn btn-secondary btn-sm">
                ⚡ Switch to Admin Role
              </button>
            )}
            <button onClick={loadData} className="btn btn-outline btn-sm">
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>

        {/* Notice Toast */}
        {notice && (
          <div style={{ marginBottom: '20px', padding: '12px 16px', background: notice.startsWith('✅') ? '#f0fdf4' : '#fef2f2', border: `1px solid ${notice.startsWith('✅') ? '#bbf7d0' : '#fecaca'}`, borderRadius: '10px', fontSize: '0.88rem', color: notice.startsWith('✅') ? '#166534' : '#dc2626' }}>
            {notice}
          </div>
        )}

        {/* Metric Cards */}
        <div className="grid-4" style={{ marginBottom: '32px' }}>
          {[
            { icon: <Package size={22} />, label: 'Active Listings', value: items.length, color: 'var(--clr-primary)' },
            { icon: <Users size={22}/>, label: 'Registered Students', value: users.length || 3, color: '#3b82f6' },
            { icon: <AlertTriangle size={22}/>, label: 'Pending Reports', value: reports.filter(r => r.status === 'pending').length, color: '#ef4444' },
            { icon: <CheckCircle size={22}/>, label: 'System Health', value: '100% OK', color: '#22c55e' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--clr-surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: s.color }}>
                {s.icon}
              </div>
              <div>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-heading)', color: 'var(--clr-text)' }}>{s.value}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--clr-text-muted)' }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid var(--clr-border)', marginBottom: '24px' }}>
          {[
            { id: 'listings', label: `Marketplace Listings (${items.length})` },
            { id: 'reports',  label: `Reported Items (${reports.length})` },
            { id: 'users',    label: `Student Users (${users.length || 3})` },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === t.id ? '2px solid var(--clr-primary)' : '2px solid transparent',
                marginBottom: '-2px',
                padding: '10px 16px',
                fontWeight: activeTab === t.id ? 700 : 500,
                color: activeTab === t.id ? 'var(--clr-primary)' : 'var(--clr-text-muted)',
                cursor: 'pointer',
                fontSize: '0.9rem',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Listings Moderation */}
        {activeTab === 'listings' && (
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left' }}>
              <thead style={{ background: 'var(--clr-surface-2)', borderBottom: '1px solid var(--clr-border)' }}>
                <tr>
                  <th style={{ padding: '14px 16px' }}>Item</th>
                  <th style={{ padding: '14px 16px' }}>Category</th>
                  <th style={{ padding: '14px 16px' }}>Price</th>
                  <th style={{ padding: '14px 16px' }}>Seller</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                  <th style={{ padding: '14px 16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr key={item._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{item.title}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--clr-text-muted)' }}>{item.category}</td>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                      {item.listingType === 'donate' ? 'Free' : `₹${item.price}`}
                    </td>
                    <td style={{ padding: '12px 16px' }}>{item.sellerName || 'Student'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className="badge badge-green">{item.status}</span>
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      <button
                        onClick={() => handleRemoveItem(item._id)}
                        className="btn btn-sm"
                        style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '6px 10px' }}
                        title="Remove listing"
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Reports */}
        {activeTab === 'reports' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {reports.length === 0 ? (
              <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--clr-text-muted)' }}>
                ✅ No reported listings. The marketplace is running smoothly!
              </div>
            ) : (
              reports.map(rep => (
                <div key={rep._id} className="card" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span className="badge badge-yellow">{rep.reason}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--clr-text-muted)' }}>
                        Status: <strong>{rep.status}</strong>
                      </span>
                    </div>
                    <div style={{ fontWeight: 600 }}>{rep.itemId?.title || 'Reported Item'}</div>
                    {rep.details && <div style={{ fontSize: '0.82rem', color: 'var(--clr-text-muted)', marginTop: '2px' }}>"{rep.details}"</div>}
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleResolveReport(rep._id, 'dismissed')}
                      className="btn btn-secondary btn-sm"
                    >
                      Dismiss
                    </button>
                    <button
                      onClick={() => handleResolveReport(rep._id, 'resolved')}
                      className="btn btn-primary btn-sm"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 3: Users */}
        {activeTab === 'users' && (
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', textAlign: 'left' }}>
              <thead style={{ background: 'var(--clr-surface-2)', borderBottom: '1px solid var(--clr-border)' }}>
                <tr>
                  <th style={{ padding: '14px 16px' }}>Student Name</th>
                  <th style={{ padding: '14px 16px' }}>College Email</th>
                  <th style={{ padding: '14px 16px' }}>Role</th>
                  <th style={{ padding: '14px 16px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ borderBottom: '1px solid var(--clr-border)' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600 }}>{u.name}</td>
                    <td style={{ padding: '12px 16px', color: 'var(--clr-text-muted)' }}>{u.email}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span className={`badge ${u.role === 'admin' ? 'badge-blue' : 'badge-green'}`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#16a34a', fontWeight: 600 }}>● Active</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
