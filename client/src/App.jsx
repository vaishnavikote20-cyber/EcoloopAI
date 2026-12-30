import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Auth from './pages/Login';
import Browse from './pages/Browse';
import ItemDetail from './pages/ItemDetail';
import UploadItem from './pages/UploadItem';
import Dashboard from './pages/Dashboard';
import MyListings from './pages/MyListings';
import AdminDashboard from './pages/AdminDashboard';
import AskEcoChat from './pages/AskEcoChat';

const NO_FOOTER_PATHS = ['/login', '/register'];

function AppLayout() {
  const location = useLocation();
  const hideFooter = NO_FOOTER_PATHS.includes(location.pathname);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/register" element={<Auth defaultTab="register" />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/items/:id" element={<ItemDetail />} />
        <Route path="/ask-eco" element={<AskEcoChat />} />

        {/* Student-protected routes */}
        <Route
          path="/upload"
          element={
            <ProtectedRoute>
              <UploadItem />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-listings"
          element={
            <ProtectedRoute>
              <MyListings />
            </ProtectedRoute>
          }
        />

        {/* Admin-only route */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireAdmin>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* 404 fallback */}
        <Route
          path="*"
          element={
            <main style={{ paddingTop: '120px', textAlign: 'center', minHeight: '80vh' }}>
              <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🍃</div>
              <h1 style={{ marginBottom: '12px' }}>404 — Page Not Found</h1>
              <p>Looks like this page doesn't exist.</p>
              <a href="/" className="btn btn-primary" style={{ marginTop: '24px', display: 'inline-flex' }}>
                Go Home
              </a>
            </main>
          }
        />
      </Routes>
      {!hideFooter && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppLayout />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
