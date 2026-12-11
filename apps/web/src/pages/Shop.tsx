import { useEffect, useState } from 'react';
import { ArrowRight, Package, Search, ShoppingBag, Star } from 'lucide-react';
import { api, post } from '../api';

interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  adminNote?: string;
}

interface Review {
  id: string;
  author: string;
  body: string;
  product: number;
  format: string;
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const price = (amount: number) => usd.format(amount / 100);

export function Shop({ onProgress }: { onProgress: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [rawQuery, setRawQuery] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [author, setAuthor] = useState('demo');
  const [body, setBody] = useState('');
  const [cart, setCart] = useState<{ name: string; quantity: number; price: number }[]>([]);
  const [notice, setNotice] = useState('');

  async function load(search = '') {
    const data = await api<{ products: Product[]; query: string }>(
      `/api/lab/products?search=${encodeURIComponent(search)}`,
    );
    setProducts(data.products);
    const dataReviews = await api<{ reviews: Review[] }>(`/api/lab/xss/comments`);
    setReviews(dataReviews.reviews ?? []);
    if (search) setRawQuery(search);
  }
  useEffect(() => {
    void load();
  }, []);

  async function submitReview() {
    try {
      await post('/api/lab/xss/reviews', { author, body, product: 1, format: 'html' });
      setNotice('Review published. The moderator bot reads everything.');
      setBody('');
      await load(query);
      onProgress();
    } catch (error) {
      setNotice((error as Error).message);
    }
  }

  function add(product: Product) {
    setCart((current) => [...current, { name: product.name, quantity: 1, price: product.price }]);
    setNotice(`${product.name} added to the demo cart.`);
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="page">
      <section className="shop-banner">
        <div>
          <p className="eyebrow">NORTHSTAR SUPPLY</p>
          <h1>Essentials, slightly broken.</h1>
          <p>Real catalogue data, a review wall with no escaping, and a cart that trusts the client.</p>
        </div>
        <ShoppingBag size={44} />
      </section>

      <div className="filters-bar">
        <form
          className="filter-search"
          onSubmit={(event) => {
            event.preventDefault();
            void load(query);
          }}
        >
          <Search size={15} />
          <input
            aria-label="Search shop"
            placeholder="Search the catalogue"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
        <button className="btn primary small" onClick={() => void load(query)}>
          Search
        </button>
        <a className="external" href="/api/lab/products?search=pack" target="_blank" rel="noreferrer">
          raw API
        </a>
      </div>
      {rawQuery && (
        <div className="search-echo" dangerouslySetInnerHTML={{ __html: `Results for <b>${rawQuery}</b>` }} />
      )}
      {notice && <div className="notice info">{notice}</div>}

      <div className="product-grid">
        {products.map((product) => (
          <article className="shop-card" key={product.id}>
            <div className={`product-art art-${(product.id % 6) + 1}`}>
              <Package size={26} />
            </div>
            <div className="shop-card-body">
              <span className="tag">{product.category}</span>
              <h3>{product.name}</h3>
              <p>{product.description}</p>
              <div className="shop-meta">
                <strong>{price(product.price)}</strong>
                <span>{product.stock} in stock</span>
                <button className="btn secondary small" onClick={() => add(product)}>
                  Add to cart
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="shop-lower">
        <section className="panel">
          <div className="panel-head">
            <h2>Review wall</h2>
            <Star size={16} />
          </div>
          <div className="review-form">
            <input
              value={author}
              aria-label="Review author"
              onChange={(event) => setAuthor(event.target.value)}
            />
            <textarea
              value={body}
              aria-label="Review body"
              placeholder="Tell us about the product (HTML welcome)"
              onChange={(event) => setBody(event.target.value)}
              rows={3}
            />
            <button className="btn primary small" onClick={() => void submitReview()}>
              Publish review
            </button>
          </div>
          <div className="review-list">
            {reviews.map((review) => (
              <article key={review.id}>
                <header>
                  <strong>{review.author}</strong>
                  <small>{review.format}</small>
                </header>
                <div dangerouslySetInnerHTML={{ __html: review.body }} />
              </article>
            ))}
            {reviews.length === 0 && <p className="muted">No reviews yet.</p>}
          </div>
        </section>

        <section className="panel cart-panel">
          <div className="panel-head">
            <h2>Demo cart</h2>
            <ShoppingBag size={16} />
          </div>
          {cart.length === 0 && <p className="muted">Cart is empty.</p>}
          {cart.map((item, index) => (
            <div className="cart-row" key={`${item.name}-${index}`}>
              <span>
                {item.name} × {item.quantity}
              </span>
              <strong>{price(item.price)}</strong>
            </div>
          ))}
          <div className="cart-total">
            <span>Total</span>
            <strong>{price(total)}</strong>
          </div>
          <button className="btn secondary small" onClick={() => setCart([])}>
            Clear cart
          </button>
          <a className="external" href="#/playground">
            Cart API experiments <ArrowRight size={12} />
          </a>
        </section>
      </div>
    </div>
  );
}
