import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ordersAPI } from '../services/api';
import { useAuth } from './AuthContext';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const { user } = useAuth();

  const [wishlist, setWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ecoloop_wishlist')) || [];
    } catch {
      return [];
    }
  });

  const [requests, setRequests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    localStorage.setItem('ecoloop_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const refreshOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setRequests([]);
      return;
    }
    try {
      const [purchasesRes, sellerRes] = await Promise.all([
        ordersAPI.getMyPurchases(),
        ordersAPI.getSellerRequests(),
      ]);
      setOrders(purchasesRes.data?.data || []);
      setRequests(sellerRes.data?.data || []);
    } catch (err) {
      console.warn('Orders sync note:', err.message);
    }
  }, [user]);

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders]);

  const toggleWishlist = (itemId) => {
    setWishlist((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const isWishlisted = (itemId) => wishlist.includes(itemId);

  const addNotification = (title, desc, type = 'info') => {
    setNotifications((prev) => [
      { id: `n-${Date.now()}`, title, desc, time: 'Just now', read: false, type },
      ...prev,
    ]);
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const sendPurchaseRequest = async (item, note = '', meetupLocation = 'Campus Student Center') => {
    const res = await ordersAPI.create({
      itemId: item._id,
      note: note || 'Interested in buying/collecting this item on campus.',
      meetupLocation,
    });
    const created = res.data?.data;
    if (created) {
      setOrders((prev) => [created, ...prev]);
      addNotification('Request Sent', `Your request for "${item.title}" was sent to ${item.sellerName}.`, 'request');
    }
    return created;
  };

  const updateOrderStatus = async (orderId, status) => {
    const res = await ordersAPI.updateStatus(orderId, status);
    const updated = res.data?.data;
    if (updated) {
      setOrders((prev) => prev.map((o) => (o._id === orderId ? updated : o)));
      setRequests((prev) => prev.map((r) => (r._id === orderId ? updated : r)));
      addNotification('Order Updated', `Order marked as ${status}.`, 'order');
    }
    return updated;
  };

  const completedOrdersCount = orders.filter((o) => o.status === 'completed').length +
    requests.filter((r) => r.status === 'completed').length;

  const sustainabilityStats = {
    itemsReused: completedOrdersCount,
    co2SavedKg: completedOrdersCount * 4,
    wasteReducedKg: completedOrdersCount * 2.5,
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AppContext.Provider
      value={{
        wishlist,
        toggleWishlist,
        isWishlisted,
        requests,
        orders,
        refreshOrders,
        sendPurchaseRequest,
        updateOrderStatus,
        notifications,
        unreadCount,
        markAllRead,
        sustainabilityStats,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
