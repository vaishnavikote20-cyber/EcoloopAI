import { createContext, useContext, useState, useEffect } from 'react';
import { SAMPLE_ITEMS } from '../data/sampleData';

const AppContext = createContext(null);

const INITIAL_REQUESTS = [
  {
    id: 'req-1',
    itemId: '1',
    itemTitle: 'Engineering Mathematics Vol. 1 & 2',
    itemImage: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&q=80',
    price: 250,
    buyerName: 'Aarav K.',
    buyerEmail: 'aarav@college.edu',
    sellerName: 'Rohan M.',
    status: 'pending',
    note: 'Can we meet near the Central Library at 4 PM?',
    createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: 'req-2',
    itemId: '3',
    itemTitle: 'Chemistry Lab Coat (Size M)',
    itemImage: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400&q=80',
    price: 0,
    buyerName: 'Vaishnavi K.',
    buyerEmail: 'vaishnavi@college.edu',
    sellerName: 'Ananya R.',
    status: 'accepted',
    note: 'Need this for tomorrow’s lab session!',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const INITIAL_ORDERS = [
  {
    id: 'ord-101',
    itemId: '2',
    itemTitle: 'Scientific Calculator Casio FX-991ES',
    itemImage: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=400&q=80',
    price: 400,
    sellerName: 'Priya S.',
    status: 'completed',
    meetupLocation: 'Main Canteen',
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'ord-102',
    itemId: '3',
    itemTitle: 'Chemistry Lab Coat (Size M)',
    itemImage: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400&q=80',
    price: 0,
    sellerName: 'Ananya R.',
    status: 'confirmed',
    meetupLocation: 'Science Block Lobby',
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
];

const INITIAL_MESSAGES = {
  '1': [
    { id: 'm1', sender: 'Rohan M.', text: 'Hi! Yes, both Vol 1 and Vol 2 are available.', time: '10:15 AM', isMine: false },
    { id: 'm2', sender: 'You', text: 'Are there any torn pages or missing chapters?', time: '10:17 AM', isMine: true },
  ],
};

const INITIAL_NOTIFICATIONS = [
  { id: 'n1', title: 'Purchase Request Accepted', desc: 'Ananya R. accepted your request for Chemistry Lab Coat.', time: '2h ago', read: false, type: 'request' },
  { id: 'n2', title: 'New Message from Rohan M.', desc: '"Hi! Yes, both Vol 1 and Vol 2 are available."', time: '5h ago', read: false, type: 'message' },
  { id: 'n3', title: 'Sustainability Milestone', desc: 'You helped save 4.2 kg of campus waste!', time: '1d ago', read: true, type: 'impact' },
];

const INITIAL_REPORTS = [
  { id: 'rep-1', itemId: '4', itemTitle: 'Dell Laptop Core i5 8th Gen', reason: 'Unclear battery health details', reportedBy: 'student42@college.edu', status: 'open', createdAt: '1d ago' },
];

export function AppProvider({ children }) {
  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('crh_wishlist')) || ['1', '3']; }
    catch { return ['1', '3']; }
  });

  const [requests, setRequests] = useState(() => {
    try { return JSON.parse(localStorage.getItem('crh_requests')) || INITIAL_REQUESTS; }
    catch { return INITIAL_REQUESTS; }
  });

  const [orders, setOrders] = useState(() => {
    try { return JSON.parse(localStorage.getItem('crh_orders')) || INITIAL_ORDERS; }
    catch { return INITIAL_ORDERS; }
  });

  const [messages, setMessages] = useState(() => {
    try { return JSON.parse(localStorage.getItem('crh_messages')) || INITIAL_MESSAGES; }
    catch { return INITIAL_MESSAGES; }
  });

  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [reports, setReports] = useState(INITIAL_REPORTS);

  useEffect(() => { localStorage.setItem('crh_wishlist', JSON.stringify(wishlist)); }, [wishlist]);
  useEffect(() => { localStorage.setItem('crh_requests', JSON.stringify(requests)); }, [requests]);
  useEffect(() => { localStorage.setItem('crh_orders', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem('crh_messages', JSON.stringify(messages)); }, [messages]);

  const toggleWishlist = (itemId) => {
    setWishlist(prev => prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]);
  };

  const isWishlisted = (itemId) => wishlist.includes(itemId);

  const addNotification = (title, desc, type = 'info') => {
    setNotifications(prev => [
      { id: `n-${Date.now()}`, title, desc, time: 'Just now', read: false, type },
      ...prev,
    ]);
  };

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const sendPurchaseRequest = (item, buyerName = 'Campus Student', note = '') => {
    const newReq = {
      id: `req-${Date.now()}`,
      itemId: item._id,
      itemTitle: item.title,
      itemImage: item.imageURL,
      price: item.price,
      buyerName,
      buyerEmail: 'student@college.edu',
      sellerName: item.sellerName,
      status: 'pending',
      note: note || 'Interested in buying/collecting this item on campus.',
      createdAt: new Date().toISOString(),
    };
    setRequests(prev => [newReq, ...prev]);
    addNotification('Purchase Request Sent', `Request sent for ${item.title}.`, 'request');
    return newReq;
  };

  const updateRequestStatus = (reqId, status) => {
    setRequests(prev => prev.map(r => {
      if (r.id !== reqId) return r;
      if (status === 'accepted') {
        setOrders(o => [
          {
            id: `ord-${Date.now()}`,
            itemId: r.itemId,
            itemTitle: r.itemTitle,
            itemImage: r.itemImage,
            price: r.price,
            sellerName: r.sellerName,
            status: 'confirmed',
            meetupLocation: 'Campus Student Center',
            createdAt: new Date().toISOString(),
          },
          ...o,
        ]);
        addNotification('Request Accepted', `${r.itemTitle} moved to My Orders.`, 'request');
      } else if (status === 'rejected') {
        addNotification('Request Declined', `Request for ${r.itemTitle} was declined.`, 'request');
      }
      return { ...r, status };
    }));
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
    addNotification('Order Updated', `Order ${orderId} marked as ${status}.`, 'order');
  };

  const sendMessage = (itemId, text, sender = 'You') => {
    if (!text.trim()) return;
    const msg = {
      id: `m-${Date.now()}`,
      sender,
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isMine: true,
    };
    setMessages(prev => ({
      ...prev,
      [itemId]: [...(prev[itemId] || []), msg],
    }));
    addNotification('Message Sent', `Sent to seller for item #${itemId}.`, 'message');
  };

  const reportItem = (item, reason) => {
    setReports(prev => [
      { id: `rep-${Date.now()}`, itemId: item._id, itemTitle: item.title, reason, reportedBy: 'student@college.edu', status: 'open', createdAt: 'Just now' },
      ...prev,
    ]);
    addNotification('Listing Reported', `Thank you. Admins will review "${item.title}".`, 'info');
  };

  const resolveReport = (reportId) => {
    setReports(prev => prev.map(r => r.id === reportId ? { ...r, status: 'resolved' } : r));
  };

  const completedOrdersCount = orders.filter(o => o.status === 'completed').length;
  const sustainabilityStats = {
    itemsReused: 1240 + completedOrdersCount,
    co2SavedKg: 820 + completedOrdersCount * 4,
    wasteReducedKg: 540 + completedOrdersCount * 2.5,
    campusMembers: 5120,
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider value={{
      items: SAMPLE_ITEMS,
      wishlist,
      toggleWishlist,
      isWishlisted,
      requests,
      sendPurchaseRequest,
      updateRequestStatus,
      orders,
      updateOrderStatus,
      messages,
      sendMessage,
      notifications,
      unreadCount,
      markAllRead,
      reports,
      reportItem,
      resolveReport,
      sustainabilityStats,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
