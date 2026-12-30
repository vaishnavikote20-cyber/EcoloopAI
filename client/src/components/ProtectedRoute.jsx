import { Navigate, Link, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main style={{ paddingTop: '120px', minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--clr-text-muted)' }}>
          <Loader2 size={22} style={{ animation: 'spin 1s linear infinite' }} />
          Verifying session...
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <main style={{ paddingTop: '120px', minHeight: '75vh', textAlign: 'center' }}>
        <div className="container" style={{ maxWidth: 460 }}>
          <ShieldAlert size={48} color="#ef4444" style={{ marginBottom: 14 }} />
          <h2 style={{ marginBottom: 8 }}>Administrator Access Only</h2>
          <p style={{ color: 'var(--clr-text-muted)', marginBottom: 22 }}>
            You do not have permission to view this page. Only authorized Ecoloop AI administrators can access the admin portal.
          </p>
          <Link to="/dashboard" className="btn btn-primary">
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return children;
}
