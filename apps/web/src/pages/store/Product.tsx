import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { api, post } from '../../api';
import {
  Breadcrumbs,
  money,
  ProductArt,
  QuantityInput,
  Stars,
  type Product,
  type Review,
} from '../../shop-ui';
import { useStore } from '../../store';

export function ProductPage() {
  const { slug = '' } = useParams();
  const { addToCart, notify } = useStore();
  const [product, setProduct] = useState<Product>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [author, setAuthor] = useState('Guest');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'details' | 'shipping' | 'repairs'>('details');

  async function load() {
    try {
      const data = await api<{ product: Product; reviews: Review[] }>(`/api/products/${slug}`);
      setProduct(data.product);
      setReviews(data.reviews ?? []);
      const all = await api<{ products: Product[] }>('/api/products?search=');
      setRelated(all.products.filter((item) => item.slug !== data.product.slug).slice(0, 3));
    } catch (reason) {
      setError((reason as Error).message);
    }
  }

  useEffect(() => {
    void load();
  }, [slug]);

  async function publishReview() {
    if (!body.trim() || !product) return;
    try {
      await post('/api/xss/reviews', { author, body, product: product.id, format: 'html' });
      setBody('');
      notify('Thanks — your review is live.');
      await load();
    } catch (reason) {
      notify((reason as Error).message, 'error');
    }
  }

  if (error) {
    return (
      <div className="page-wrap empty-inline">
        <h1>Product not found</h1>
        <p>{error}</p>
        <Link className="button secondary" to="/shop">
          Back to the collection
        </Link>
      </div>
    );
  }
  if (!product) return <div className="page-wrap muted">Loading product…</div>;

  return (
    <div className="page-wrap">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: '/shop' },
          { label: product.category, to: `/shop?category=${product.category}` },
          { label: product.name },
        ]}
      />

      <div className="product-detail">
        <div className="product-gallery">
          <ProductArt product={product} large />
          <div className="gallery-row">
            <ProductArt product={product} />
            <ProductArt product={product} />
            <ProductArt product={product} />
          </div>
        </div>

        <div className="product-summary">
          <span className="product-category">{product.category}</span>
          <h1>{product.name}</h1>
          <div className="rating-line">
            <Stars value={4.7} count={38 + product.id * 6} />
            <a href="#reviews">Read reviews</a>
          </div>
          <p className="price-lg">{money(product.price)}</p>
          <p className="lede">{product.description}</p>

          <div className="purchase-row">
            <QuantityInput value={quantity} onChange={setQuantity} max={Math.max(1, product.stock)} />
            <button
              className="button primary grow"
              onClick={() => addToCart(product, quantity)}
              disabled={product.stock === 0}
            >
              Add to bag · {money(product.price * quantity)}
            </button>
          </div>
          <p className={`stock ${product.stock < 10 ? 'low' : ''}`}>
            {product.stock === 0
              ? 'Out of stock'
              : product.stock < 10
                ? `Only ${product.stock} left in stock`
                : 'In stock, ships within 24 hours'}
          </p>

          <div className="mini-benefits">
            <span>
              <Truck size={15} /> Free shipping over $100
            </span>
            <span>
              <ShieldCheck size={15} /> Lifetime repairs
            </span>
            <span>
              <Check size={15} /> 30-day returns
            </span>
          </div>

          <div className="accordion">
            {[
              {
                key: 'details',
                title: 'Details & materials',
                copy: 'Recycled nylon, aluminium hardware and replaceable parts. Every component can be ordered separately from our repair desk.',
              },
              {
                key: 'shipping',
                title: 'Shipping & returns',
                copy: 'Orders leave our Northstar workshop within one business day. Returns are free within 30 days, unused and in original packaging.',
              },
              {
                key: 'repairs',
                title: 'Repairs & care',
                copy: 'Wipe with a damp cloth. Do not machine wash. If a zip or strap fails, send it back and we will repair it for the life of the product.',
              },
            ].map((item) => (
              <section key={item.key} className={tab === item.key ? 'open' : ''}>
                <button onClick={() => setTab(tab === item.key ? 'details' : (item.key as typeof tab))}>
                  <span>{item.title}</span>
                  {tab === item.key ? <Minus size={15} /> : <Plus size={15} />}
                </button>
                {tab === item.key && <p>{item.copy}</p>}
              </section>
            ))}
          </div>
        </div>
      </div>

      <section className="reviews" id="reviews">
        <div className="section-head">
          <div>
            <p className="eyebrow">REVIEWS</p>
            <h2>What people are saying</h2>
          </div>
          <Stars value={4.7} count={reviews.length + 36} />
        </div>
        <div className="review-layout">
          <div className="review-list">
            {reviews.length === 0 && <p className="muted">No reviews yet. Be the first.</p>}
            {reviews.map((review) => (
              <article className="review" key={review.id}>
                <header>
                  <strong>{review.author}</strong>
                  <Stars value={5} />
                </header>
                <div dangerouslySetInnerHTML={{ __html: review.body }} />
                <small>Verified buyer · {new Date(review.at ?? Date.now()).toLocaleDateString()}</small>
              </article>
            ))}
          </div>
          <form
            className="review-form"
            onSubmit={(event) => {
              event.preventDefault();
              void publishReview();
            }}
          >
            <h3>Write a review</h3>
            <label>
              Name
              <input value={author} onChange={(event) => setAuthor(event.target.value)} />
            </label>
            <label>
              Review
              <textarea
                rows={4}
                required
                value={body}
                onChange={(event) => setBody(event.target.value)}
                placeholder="How has this product worked for you?"
              />
            </label>
            <button className="button primary">Publish review</button>
            <small>Reviews are published instantly.</small>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">YOU MAY ALSO LIKE</p>
            <h2>Complete the setup</h2>
          </div>
          <Link className="text-link" to="/shop">
            View all
          </Link>
        </div>
        <div className="product-grid three">
          {related.map((item) => (
            <Link className="related-card" to={`/product/${item.slug}`} key={item.id}>
              <ProductArt product={item} />
              <span>
                <strong>{item.name}</strong>
                <small>{money(item.price)}</small>
              </span>
              <ArrowLeft size={14} className="flip" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
