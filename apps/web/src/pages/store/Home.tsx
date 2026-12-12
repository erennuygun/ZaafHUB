import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { api } from '../../api';
import { money, ProductCard, ProductArt, Stars, type Product } from '../../shop-ui';

const CATEGORIES = [
  {
    name: 'Carry',
    copy: 'Packs and bottles for the daily commute.',
    tone: 'tone-1',
    count: '2 essentials',
  },
  {
    name: 'Desk',
    copy: 'Tools that make a small workspace feel considered.',
    tone: 'tone-2',
    count: '3 essentials',
  },
  {
    name: 'Audio',
    copy: 'Quiet, comfortable listening for open offices.',
    tone: 'tone-3',
    count: '1 essential',
  },
];

export function Home() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    void api<{ products: Product[] }>('/api/products?search=').then((data) => setProducts(data.products));
  }, []);

  const featured = products.filter((product) => [1, 2, 3, 5].includes(product.id));
  const heroProduct = products.find((product) => product.id === 1) ?? products[0];

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">NORTHSTAR SUPPLY · EST. 2018</p>
          <h1>
            Everyday carry,
            <br />
            <span>thoughtfully made.</span>
          </h1>
          <p className="lede">
            Practical objects for the desk, the commute and the space in between. Designed in small batches,
            built to be repaired, kept for years.
          </p>
          <div className="hero-actions">
            <Link className="button primary" to="/shop">
              Shop the collection <ArrowRight size={16} />
            </Link>
            <Link className="text-link" to="/product/commuter-pack">
              Meet the Commuter Pack
            </Link>
          </div>
          <div className="hero-note">
            <Stars value={4.8} count={412} />
            <span>Loved by 12,000+ commuters</span>
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-image">
            <img src="/products/catalog.png" alt="Northstar Supply collection" />
          </div>
          {heroProduct && (
            <Link className="hero-product" to={`/product/${heroProduct.slug}`}>
              <ProductArt product={heroProduct} />
              <span>
                <small>Best seller</small>
                <strong>{heroProduct.name}</strong>
                <b>{money(heroProduct.price)}</b>
              </span>
            </Link>
          )}
        </div>
      </section>

      <section className="value-strip">
        <div>
          <Truck size={19} />
          <span>
            <strong>Free shipping over $100</strong>
            <small>Carbon-neutral delivery in 2–4 days</small>
          </span>
        </div>
        <div>
          <RotateCcw size={19} />
          <span>
            <strong>30-day returns</strong>
            <small>No questions, no restocking fees</small>
          </span>
        </div>
        <div>
          <ShieldCheck size={19} />
          <span>
            <strong>Lifetime repairs</strong>
            <small>We keep spare parts for every product</small>
          </span>
        </div>
        <div>
          <Leaf size={19} />
          <span>
            <strong>Responsible materials</strong>
            <small>Recycled nylon and FSC-certified wood</small>
          </span>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">SHOP BY CATEGORY</p>
            <h2>Built around your day</h2>
          </div>
          <Link className="text-link" to="/shop">
            All products <ArrowRight size={14} />
          </Link>
        </div>
        <div className="category-grid">
          {CATEGORIES.map((category) => {
            const sample = products.find((product) => product.category === category.name);
            return (
              <Link
                className={`category-card ${category.tone}`}
                key={category.name}
                to={`/shop?category=${category.name}`}
              >
                <div>
                  <small>{category.count}</small>
                  <h3>{category.name}</h3>
                  <p>{category.copy}</p>
                  <span>
                    Explore <ArrowRight size={13} />
                  </span>
                </div>
                {sample && <ProductArt product={sample} />}
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <p className="eyebrow">THE SHORT LIST</p>
            <h2>Most-loved this season</h2>
          </div>
          <Link className="text-link" to="/shop?sort=price">
            Shop all <ArrowRight size={14} />
          </Link>
        </div>
        <div className="product-grid">
          {featured.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      </section>

      <section className="editorial">
        <div className="editorial-art">
          <ProductArt product={{ slug: 'commuter-pack', name: 'Commuter Pack', id: 1 }} large />
        </div>
        <div>
          <p className="eyebrow">DESIGNED FOR THE IN-BETWEEN</p>
          <h2>A quieter kind of everyday bag.</h2>
          <p>
            The Commuter Pack began as a sketch for a friend who cycled to work. Six prototypes later it
            became a structured, repairable pack with a place for everything — and nothing you do not need.
          </p>
          <ul className="check-list">
            <li>Recycled 600D nylon with a water-resistant finish</li>
            <li>Padded 16-inch laptop sleeve and quick-access top pocket</li>
            <li>Replaceable zips, straps and buckles</li>
          </ul>
          <Link className="button secondary" to="/product/commuter-pack">
            Read the story <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="section testimonials">
        <div className="section-head">
          <div>
            <p className="eyebrow">FROM THE COMMUNITY</p>
            <h2>Notes from the people who carry it</h2>
          </div>
        </div>
        <div className="testimonial-grid">
          {[
            ['“The only bag I have not wanted to replace in three years.”', 'Maya R.', 'Commuter Pack'],
            [
              '“The keyboard sounds like a much more expensive one.”',
              'Jonas K.',
              'Compact Mechanical Keyboard',
            ],
            ['“Quiet, light, and the cushions actually breathe.”', 'Priya S.', 'Over-Ear Headphones'],
          ].map(([quote, name, product]) => (
            <blockquote key={name}>
              <Stars value={5} />
              <p>{quote}</p>
              <footer>
                <strong>{name}</strong>
                <small>{product}</small>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      <section className="newsletter">
        <div>
          <p className="eyebrow">THE NORTHSTAR LETTER</p>
          <h2>New objects, repair notes and very occasional discounts.</h2>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            (event.currentTarget.querySelector('input') as HTMLInputElement).value = '';
            alert('Thanks — you are on the list.');
          }}
        >
          <input type="email" required placeholder="you@example.com" aria-label="Email address" />
          <button className="button primary">Subscribe</button>
        </form>
      </section>
    </div>
  );
}
