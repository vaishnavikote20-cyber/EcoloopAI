import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import CollegeLogo from './CollegeLogo';
import './components.css';

const footerLinks = {
  Marketplace: [
    { label: 'Browse Items',    to: '/browse'   },
    { label: 'Sell an Item',    to: '/upload'   },
    { label: 'Donate',          to: '/upload'   },
    { label: 'Exchange',        to: '/upload'   },
  ],
  Account: [
    { label: 'Register',        to: '/register' },
    { label: 'Login',           to: '/login'    },
    { label: 'My Dashboard',    to: '/dashboard'},
    { label: 'My Listings',     to: '/my-listings' },
  ],
  Support: [
    { label: 'How It Works',    to: '/#how-it-works' },
    { label: 'Contact Us',      to: '/contact'  },
    { label: 'Report an Item',  to: '/browse'   },
  ],
};

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div className="footer-brand">
            <Link to="/" className="navbar-logo">
              <CollegeLogo size={40} variant="light" />
              <div className="navbar-logo-text">
                <span className="navbar-logo-name footer-logo-name">Ecoloop AI</span>
                <span className="navbar-logo-tagline footer-logo-tagline">Reuse. Recycle. Reimagine.</span>
              </div>
            </Link>
            <p>
              A student-exclusive sustainability marketplace built by Team RageCoders
              at Guru Nanak Dev Engineering College, Bidar (Dept. of CSE).
              Save money, reduce waste, and build a circular campus community.
            </p>
            <span className="footer-tagline-badge">
              <Heart size={13} /> Team RageCoders • GNDEC Bidar
            </span>
          </div>

          {/* Link Columns */}
          {Object.entries(footerLinks).map(([heading, links]) => (
            <div className="footer-col" key={heading}>
              <h4>{heading}</h4>
              <nav className="footer-links">
                {links.map(link => (
                  <Link key={link.label} to={link.to} className="footer-link">
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <span>© {year} Ecoloop AI — Team RageCoders, GNDEC Bidar. All rights reserved.</span>
          <div className="footer-bottom-links">
            <Link to="/privacy" className="footer-link" style={{ fontSize: '0.8rem' }}>Privacy</Link>
            <Link to="/terms"   className="footer-link" style={{ fontSize: '0.8rem' }}>Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
