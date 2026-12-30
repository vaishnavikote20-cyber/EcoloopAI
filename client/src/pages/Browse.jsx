import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, Loader2 } from 'lucide-react';
import ItemCard from '../components/ItemCard';
import { SAMPLE_ITEMS, CATEGORIES } from '../data/sampleData';
import { itemsAPI } from '../services/api';

const CONDITIONS    = ['All', 'New', 'Like New', 'Good', 'Fair'];
const LISTING_TYPES = ['All', 'sell', 'donate', 'exchange'];
const SORT_OPTIONS  = [
  { val: 'newest',     label: 'Newest First'   },
  { val: 'oldest',     label: 'Oldest First'   },
  { val: 'price-asc',  label: 'Price: Low → High' },
  { val: 'price-desc', label: 'Price: High → Low' },
];

export default function Browse() {
  const [searchParams] = useSearchParams();

  const [search,      setSearch]      = useState(searchParams.get('search') || '');
  const [category,    setCategory]    = useState(searchParams.get('category') || 'All');
  const [condition,   setCondition]   = useState('All');
  const [type,        setType]        = useState('All');
  const [minPrice,    setMinPrice]    = useState('');
  const [maxPrice,    setMaxPrice]    = useState('');
  const [sort,        setSort]        = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  const [items,   setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [useFallback, setUseFallback] = useState(false);

  // ── Fetch live listings from MongoDB backend (with safe fallback) ────────
  useEffect(() => {
    let cancelled = false;

    const fetchItems = async () => {
      setLoading(true);
      setError('');
      try {
        const params = { sort };
        if (search)              params.search      = search;
        if (category !== 'All') params.category    = CATEGORIES.find(c => c.id === category)?.label || category;
        if (condition !== 'All') params.condition   = condition;
        if (type      !== 'All') params.listingType = type;
        if (minPrice)            params.minPrice    = minPrice;
        if (maxPrice)            params.maxPrice    = maxPrice;

        const res = await itemsAPI.getAll(params);
        const liveItems = res.data?.data?.items || [];
        if (!cancelled) {
          if (liveItems.length > 0 || hasAnyFilter(search, category, condition, type, minPrice, maxPrice)) {
            setItems(liveItems);
            setUseFallback(false);
          } else {
            setUseFallback(true);
            setItems([]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          setUseFallback(true);
          setError('');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = setTimeout(fetchItems, search ? 400 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search, category, condition, type, minPrice, maxPrice, sort]);

  const hasAnyFilter = (s, c, cond, t, minP, maxP) =>
    Boolean(s || c !== 'All' || cond !== 'All' || t !== 'All' || minP || maxP);

  const displayItems = useMemo(() => {
    if (!useFallback) return items;
    const catLabel = CATEGORIES.find(c => c.id === category)?.label;
    let list = SAMPLE_ITEMS.filter(item => {
      if (search && !item.title.toLowerCase().includes(search.toLowerCase()) &&
                    !item.description.toLowerCase().includes(search.toLowerCase()) &&
                    !item.category.toLowerCase().includes(search.toLowerCase())) return false;
      if (category !== 'All' && item.category !== catLabel) return false;
      if (condition !== 'All' && item.condition !== condition) return false;
      if (type !== 'All' && item.listingType !== type) return false;
      if (minPrice && item.price < Number(minPrice)) return false;
      if (maxPrice && item.price > Number(maxPrice)) return false;
      return true;
    });
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sort === 'oldest') list = [...list].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else list = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return list;
  }, [useFallback, items, search, category, condition, type, minPrice, maxPrice, sort]);

  const clearFilters = () => {
    setSearch(''); setCategory('All'); setCondition('All');
    setType('All'); setMinPrice(''); setMaxPrice('');
  };

  const hasActiveFilters = search || category !== 'All' || condition !== 'All' || type !== 'All' || minPrice || maxPrice;

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm">

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>Browse Items</h1>
        </div>

        {/* Search + Controls Row */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
            <span style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--clr-text-light)', display: 'flex' }}>
              <Search size={17} />
            </span>
            <input
              id="browse-search-input"
              type="text"
              className="form-input"
              style={{ paddingLeft: '42px' }}
              placeholder="Search items…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          {/* Sort */}
          <select
            id="browse-sort-select"
            className="form-select"
            style={{ width: 'auto', minWidth: '170px' }}
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
          </select>

          {/* Filter toggle */}
          <button
            className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowFilters(!showFilters)}
            id="browse-filter-toggle"
          >
            <SlidersHorizontal size={16} />
            Filters {hasActiveFilters ? '●' : ''}
          </button>

          {/* Clear filters */}
          {hasActiveFilters && (
            <button
              className="btn btn-sm"
              style={{ background: '#fef2f2', color: '#dc2626', border: '1.5px solid #fecaca' }}
              onClick={clearFilters}
              id="browse-clear-btn"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="card" style={{ padding: '20px', marginBottom: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px' }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select id="filter-category" className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
                <option value="All">All Categories</option>
                {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Condition</label>
              <select id="filter-condition" className="form-select" value={condition} onChange={e => setCondition(e.target.value)}>
                {CONDITIONS.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Listing Type</label>
              <select id="filter-type" className="form-select" value={type} onChange={e => setType(e.target.value)}>
                {LISTING_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t === 'All' ? 'All Types' : t.charAt(0).toUpperCase() + t.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Min Price (₹)</label>
              <input id="filter-minprice" type="number" className="form-input" placeholder="0" value={minPrice} onChange={e => setMinPrice(e.target.value)} min="0" />
            </div>
            <div className="form-group">
              <label className="form-label">Max Price (₹)</label>
              <input id="filter-maxprice" type="number" className="form-input" placeholder="Any" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} min="0" />
            </div>
          </div>
        )}

        {/* Results count */}
        <p style={{ fontSize: '0.88rem', color: 'var(--clr-text-muted)', marginBottom: '20px' }}>
          {loading
            ? 'Searching…'
            : <><strong style={{ color: 'var(--clr-text)' }}>{displayItems.length}</strong> item{displayItems.length !== 1 ? 's' : ''} found</>
          }
        </p>

        {/* Grid / Loading / Error / Empty states */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px', gap: '12px', color: 'var(--clr-text-muted)' }}>
            <Loader2 size={22} style={{ animation: 'spin 1s linear infinite' }} />
            Loading items…
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--clr-surface)', borderRadius: 16, border: '1px solid #fecaca' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>⚠️</div>
            <h3 style={{ marginBottom: '8px', color: '#ef4444' }}>Unable to load marketplace items</h3>
            <p style={{ color: 'var(--clr-text-muted)', maxWidth: 460, margin: '0 auto' }}>
              {error} — Make sure the Ecoloop AI backend server is running and connected to MongoDB Atlas.
            </p>
          </div>
        ) : displayItems.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '24px' }}>
            {displayItems.map(item => <ItemCard key={item._id} item={item} />)}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '80px 20px' }}>
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🔍</div>
            <h3 style={{ marginBottom: '8px' }}>No items found</h3>
            <p>Try different keywords or clear your filters.</p>
            <button className="btn btn-outline" style={{ marginTop: '20px' }} onClick={clearFilters}>
              Clear Filters
            </button>
          </div>
        )}

      </div>
    </main>
  );
}
