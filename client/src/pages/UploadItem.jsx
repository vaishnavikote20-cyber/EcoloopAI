import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Upload, Image as ImageIcon, CheckCircle, Loader2, Sparkles, ArrowRight } from 'lucide-react';
import { CATEGORIES } from '../data/sampleData';
import { itemsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CONDITIONS    = ['New', 'Like New', 'Good', 'Fair'];
const LISTING_TYPES = [
  { val: 'sell',     label: 'Sell',     desc: 'Set a price and sell to another student.' },
  { val: 'donate',   label: 'Donate',   desc: 'Give away for free to someone who needs it.' },
  { val: 'exchange', label: 'Exchange', desc: 'Trade for something else you need.' },
];

const DEFAULT_CATEGORY_IMAGES = {
  'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
  'Electronics': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
  'Lab Equipment': 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80',
  'Stationery': 'https://images.unsplash.com/photo-1600267165477-6d4cc741b379?w=600&q=80',
  'Clothing': 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=600&q=80',
  'Instruments': 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80',
  'Sports': 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600&q=80',
  'Other': 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=600&q=80',
};

export default function UploadItem() {
  const { user, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '', category: '', description: '',
    price: '', condition: 'Good', listingType: 'sell',
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [loading,  setLoading]  = useState(false);
  const [success,  setSuccess]  = useState(false);
  const [error,    setError]    = useState('');
  const [createdItem, setCreatedItem] = useState(null);

  const update = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError('Image must be smaller than 5MB.'); return; }
    setError('');
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title || !form.category || !form.description) {
      setError('Please fill in all required fields.');
      return;
    }
    if (form.listingType === 'sell' && (!form.price || Number(form.price) < 0)) {
      setError('Please enter a valid price.');
      return;
    }
    setLoading(true);

    try {
      const finalImage = imagePreview || DEFAULT_CATEGORY_IMAGES[form.category] || DEFAULT_CATEGORY_IMAGES['Other'];

      const payload = {
        title:       form.title.trim(),
        category:    form.category,
        description: form.description.trim(),
        condition:   form.condition,
        listingType: form.listingType,
        price:       form.listingType === 'sell' ? Number(form.price) : 0,
        imageURL:    finalImage,
        sellerName:  user?.name || 'Verified Student',
        sellerEmail: user?.email || 'student@college.edu',
      };

      const res = await itemsAPI.create(payload);
      setCreatedItem(res.data.data);
      setSuccess(true);
    } catch (err) {
      setError(err.message || 'Failed to create listing. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSuccess(false);
    setCreatedItem(null);
    setForm({ title: '', category: '', description: '', price: '', condition: 'Good', listingType: 'sell' });
    setImagePreview(null);
  };

  if (!user) {
    return (
      <main style={{ paddingTop: '110px', minHeight: '80vh', textAlign: 'center' }}>
        <div className="container" style={{ maxWidth: '480px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📦</div>
          <h2>Sign In to List Items</h2>
          <p style={{ marginTop: '8px', color: 'var(--clr-text-muted)' }}>
            Only verified college students can upload items to the marketplace.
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

  if (success) {
    return (
      <main style={{ paddingTop: '90px', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--clr-bg)' }}>
        <div style={{ textAlign: 'center', padding: '40px', maxWidth: '480px' }} className="card">
          <div style={{ width: 80, height: 80, background: 'var(--clr-primary-pale)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', color: 'var(--clr-primary)' }}>
            <CheckCircle size={40} />
          </div>
          <h2 style={{ marginBottom: '10px' }}>Item Listed Successfully!</h2>
          <p style={{ marginBottom: '20px', color: 'var(--clr-text-muted)' }}>
            <strong>"{form.title}"</strong> is now live on Campus Reuse Hub. Other students can view and contact you.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
            <Link to="/browse" className="btn btn-primary" style={{ justifyContent: 'center' }}>
              <ArrowRight size={16} /> View on Marketplace
            </Link>
            <Link to="/my-listings" className="btn btn-secondary" style={{ justifyContent: 'center' }}>
              Manage in My Listings
            </Link>
            <button className="btn btn-outline" onClick={resetForm} style={{ justifyContent: 'center' }}>
              Upload Another Item
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main style={{ paddingTop: '90px', minHeight: '100vh', background: 'var(--clr-bg)' }}>
      <div className="container section-sm" style={{ maxWidth: '720px' }}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '6px' }}>List an Item</h1>
          <p>Share your unused items with fellow students on campus.</p>
        </div>

        {error && <div className="error-msg" style={{ marginBottom: '20px' }}><span>⚠️</span> {error}</div>}

        <form onSubmit={handleSubmit} id="upload-item-form">
          {/* Listing Type Selector */}
          <div style={{ marginBottom: '28px' }}>
            <label className="form-label" style={{ display: 'block', marginBottom: '12px' }}>Listing Type *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              {LISTING_TYPES.map(t => (
                <label key={t.val} htmlFor={`type-${t.val}`} style={{
                  border: `2px solid ${form.listingType === t.val ? 'var(--clr-primary)' : 'var(--clr-border)'}`,
                  background: form.listingType === t.val ? 'var(--clr-primary-pale)' : 'var(--clr-surface)',
                  borderRadius: '12px', padding: '14px', cursor: 'pointer', transition: 'all 0.2s'
                }}>
                  <input id={`type-${t.val}`} type="radio" name="listingType" value={t.val} checked={form.listingType === t.val} onChange={update('listingType')} style={{ display: 'none' }} />
                  <div style={{ fontWeight: 700, color: form.listingType === t.val ? 'var(--clr-primary)' : 'var(--clr-text)', marginBottom: '4px' }}>{t.label}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>{t.desc}</div>
                </label>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Title */}
            <div className="form-group">
              <label className="form-label" htmlFor="item-title">Item Name *</label>
              <input id="item-title" type="text" className="form-input" placeholder="e.g. Engineering Mathematics Vol. 1" value={form.title} onChange={update('title')} required />
            </div>

            {/* Category */}
            <div className="form-group">
              <label className="form-label" htmlFor="item-category">Category *</label>
              <select id="item-category" className="form-select" value={form.category} onChange={update('category')} required>
                <option value="">Select a category</option>
                {CATEGORIES.map(c => <option key={c.id} value={c.label}>{c.label}</option>)}
              </select>
            </div>

            {/* Condition + Price */}
            <div style={{ display: 'grid', gridTemplateColumns: form.listingType === 'sell' ? '1fr 1fr' : '1fr', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="item-condition">Condition *</label>
                <select id="item-condition" className="form-select" value={form.condition} onChange={update('condition')}>
                  {CONDITIONS.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              {form.listingType === 'sell' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="item-price">Price (₹) *</label>
                  <input id="item-price" type="number" className="form-input" placeholder="e.g. 250" value={form.price} onChange={update('price')} min="0" required />
                </div>
              )}
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label" htmlFor="item-desc">Description *</label>
              <textarea id="item-desc" className="form-textarea" placeholder="Describe condition, edition, brand, and campus meeting location…" value={form.description} onChange={update('description')} rows={4} required />
            </div>

            {/* Image Upload */}
            <div className="form-group">
              <label className="form-label">Item Photo (Optional)</label>
              <label htmlFor="item-image" style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                border: '2px dashed var(--clr-border)', borderRadius: '12px', padding: '24px',
                cursor: 'pointer', background: imagePreview ? 'transparent' : 'var(--clr-surface-2)',
                transition: 'border-color 0.2s', minHeight: '130px',
              }}>
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" style={{ maxHeight: '180px', borderRadius: '8px', objectFit: 'cover' }} />
                ) : (
                  <>
                    <ImageIcon size={32} color="var(--clr-text-light)" style={{ marginBottom: '8px' }} />
                    <span style={{ fontWeight: 600, color: 'var(--clr-text)', fontSize: '0.9rem' }}>Upload Photo or use smart category image</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--clr-text-muted)' }}>PNG, JPG up to 5MB</span>
                  </>
                )}
                <input id="item-image" type="file" accept="image/*" onChange={handleImage} style={{ display: 'none' }} />
              </label>
              {imagePreview && (
                <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: '8px', alignSelf: 'flex-start' }} onClick={() => setImagePreview(null)}>
                  Remove Photo
                </button>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg" style={{ justifyContent: 'center', marginTop: '8px' }} disabled={loading} id="upload-submit-btn">
              {loading
                ? <><Loader2 size={18} style={{ animation: 'spin 0.8s linear infinite' }} /> Submitting Listing…</>
                : <><Upload size={18} /> Publish Listing</>
              }
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
