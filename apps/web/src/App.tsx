import { useEffect, useState } from 'react';
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { StoreProvider, useStore } from './store';
import { Home } from './pages/store/Home';
import { Catalog } from './pages/store/Catalog';
import { ProductPage } from './pages/store/Product';
import { SearchResults } from './pages/store/Search';
import { Cart } from './pages/store/Cart';
import { Checkout } from './pages/store/Checkout';
import { OrderDetail, Orders } from './pages/store/Orders';
import { Account } from './pages/store/Account';
import { Login, Register } from './pages/store/Auth';
import { Lab } from './pages/store/Lab';

const CATEGORY_LINKS = [
  { label: 'Shop all', to: '/shop' },
  { label: 'Carry', to: '/shop?category=Carry' },
  { label: 'Desk', to: '/shop?category=Desk' },
  { label: 'Audio', to: '/shop?category=Audio' },
  { label: 'Our story', to: '/#story' },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Header() {
  const { cartCount, session } = useStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [term, setTerm] = useState('');
  const [menu, setMenu] = useState(false);

  useEffect(() => setMenu(false), [pathname]);

  return (
    <>
      <div className="promo-bar">
        <span>Free carbon-neutral shipping on orders over $100</span>
        <span className="promo-right">30-day returns · Lifetime repairs</span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <button className="icon-button mobile-only" aria-label="Open menu" onClick={() => setMenu(!menu)}>
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link to="/" className="logo">
            <span className="logo-mark">N</span>
            <span>
              <strong>Northstar</strong>
              <small>Supply Co.</small>
            </span>
          </Link>

          <nav className={`main-nav ${menu ? 'open' : ''}`} aria-label="Store">
            {CATEGORY_LINKS.map((item) =>
              item.to === '/#story' ? (
                <a key={item.label} href="/#story">
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className={({ isActive }) =>
                    isActive && (item.to !== '/shop' || pathname === '/shop') ? 'active' : ''
                  }
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>

          <form
            className="header-search"
            onSubmit={(event) => {
              event.preventDefault();
              navigate(term.trim() ? `/search?q=${encodeURIComponent(term.trim())}` : '/search');
            }}
          >
            <Search size={15} />
            <input
              aria-label="Search Northstar Supply"
              placeholder="Search"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </form>

          <div className="header-actions">
            <Link className="header-account" to={session ? '/account' : '/login'}>
              <UserRound size={18} />
              <span>{session ? session.username : 'Sign in'}</span>
            </Link>
            <Link className="bag-link" to="/cart">
              <ShoppingBag size={18} />
              <span>Bag</span>
              {cartCount > 0 && <b>{cartCount}</b>}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <Link to="/" className="logo light">
            <span className="logo-mark">N</span>
            <span>
              <strong>Northstar</strong>
              <small>Supply Co.</small>
            </span>
          </Link>
          <p>Practical objects for the desk, the commute and the space in between.</p>
          <form
            className="footer-news"
            onSubmit={(event) => {
              event.preventDefault();
              alert('Thanks — you are on the list.');
            }}
          >
            <input type="email" required placeholder="Email address" aria-label="Newsletter email" />
            <button aria-label="Subscribe">
              <ChevronDown size={16} className="rotate" />
            </button>
          </form>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/shop">All products</Link>
          <Link to="/shop?category=Carry">Carry</Link>
          <Link to="/shop?category=Desk">Desk</Link>
          <Link to="/shop?category=Audio">Audio</Link>
        </div>
        <div>
          <h4>Help</h4>
          <Link to="/orders">Track an order</Link>
          <Link to="/account">Returns & repairs</Link>
          <Link to="/account">Shipping</Link>
          <Link to="/account">Contact us</Link>
        </div>
        <div>
          <h4>Company</h4>
          <a href="/#story">Our story</a>
          <a href="/#story">Materials</a>
          <Link to="/lab">Security research</Link>
          <a href="/sitemap.xml">Sitemap</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Northstar Supply Co. A demo storefront.</span>
        <span>Privacy · Terms · Accessibility</span>
        <span className="footer-note">Built in Northstar. Repaired for life.</span>
      </div>
    </footer>
  );
}

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind}`} role="status">
      {toast.message}
    </div>
  );
}

function Shell() {
  return (
    <>
      <ScrollToTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Catalog />} />
          <Route path="/product/:slug" element={<ProductPage />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/account" element={<Account />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </StoreProvider>
  );
}
