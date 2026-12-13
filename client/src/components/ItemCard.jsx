import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import './components.css';

// Listing type → badge color
const TYPE_BADGE = {
  sell:     { label: 'For Sale',  cls: 'badge-blue'   },
  donate:   { label: 'Free',      cls: 'badge-green'  },
  exchange: { label: 'Exchange',  cls: 'badge-yellow' },
};

// Condition → color
const COND_COLOR = {
  'New':       '#22c55e',
  'Like New':  '#4caf7d',
  'Good':      '#f59e0b',
  'Fair':      '#ef4444',
};

export default function ItemCard({ item }) {
  const {
    _id,
    title        = 'Untitled Item',
    category     = 'General',
    price        = 0,
    condition    = 'Good',
    listingType  = 'sell',
    imageURL,
    sellerName   = 'Student',
    createdAt,
  } = item;

  const badge = TYPE_BADGE[listingType] ?? TYPE_BADGE.sell;
  const isFree = listingType === 'donate' || price === 0;

  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7)  return `${days}d ago`;
    return `${Math.floor(days / 7)}w ago`;
  };

  return (
    <Link to={`/items/${_id}`} className="item-card" id={`item-card-${_id}`}>
      {/* Image */}
      <div className="item-card-img">
        {imageURL ? (
          <img src={imageURL} alt={title} loading="lazy" />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            background: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2.5rem'
          }}>
            📦
          </div>
        )}
        {/* Listing type badge */}
        <div className="item-card-type">
          <span className={`badge ${badge.cls}`}>{badge.label}</span>
        </div>
        {/* Wishlist button (placeholder for Phase 6) */}
        <button className="item-card-wishlist" aria-label="Save item" onClick={e => e.preventDefault()}>
          <Heart size={15} />
        </button>
      </div>

      {/* Body */}
      <div className="item-card-body">
        <span className="item-card-category">{category}</span>

        <h3 className="item-card-title">{title}</h3>

        {/* Condition & seller */}
        <div className="item-card-meta">
          <span style={{ color: COND_COLOR[condition] || '#2563eb', fontWeight: 600 }}>●</span>
          <span>{condition}</span>
          <span style={{ margin: '0 2px', color: '#cbd5e1' }}>·</span>
          <span>{sellerName}</span>
          {createdAt && (
            <>
              <span style={{ margin: '0 2px', color: '#cbd5e1' }}>·</span>
              <span>{timeAgo(createdAt)}</span>
            </>
          )}
        </div>

        {/* Price */}
        <div className="item-card-footer">
          <span className={`item-card-price ${isFree ? 'free' : ''}`}>
            {isFree ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
          </span>
          <span className="btn btn-primary btn-sm" style={{ padding: '6px 14px', fontSize: '0.78rem' }}>
            View
          </span>
        </div>
      </div>
    </Link>
  );
}
