import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { api } from '../../api';
import { Breadcrumbs, ProductCard, type Product } from '../../shop-ui';

const CATEGORIES = ['All', 'Carry', 'Desk', 'Audio'];
const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Alphabetical' },
];

export function Catalog() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? 'All';
  const sort = params.get('sort') ?? 'featured';
  const search = params.get('q') ?? '';
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    void api<{ products: Product[] }>(`/api/products?search=${encodeURIComponent(search)}`)
      .then((data) => setProducts(data.products))
      .finally(() => setLoading(false));
  }, [search]);

  const visible = useMemo(() => {
    let list = products.filter((product) => category === 'All' || product.category === category);
    if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, category, sort]);

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value || value === 'All' || value === 'featured') next.delete(key);
    else next.set(key, value);
    setParams(next);
  }

  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop' }]} />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">THE COLLECTION</p>
          <h1>{category === 'All' ? 'Everyday essentials' : category}</h1>
          <p>
            {category === 'All'
              ? 'Six objects we use every day, made to be kept rather than replaced.'
              : `Our ${category.toLowerCase()} collection, designed for the daily routine.`}
          </p>
        </div>
        <span className="result-count">{visible.length} products</span>
      </header>

      <div className="catalog-toolbar">
        <div className="category-tabs">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              className={category === item ? 'active' : ''}
              onClick={() => update('category', item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="sort-select">
          <SlidersHorizontal size={14} />
          <select
            value={sort}
            onChange={(event) => update('sort', event.target.value)}
            aria-label="Sort products"
          >
            {SORTS.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <p className="muted">Loading products…</p>
      ) : visible.length === 0 ? (
        <div className="empty-inline">
          <h2>No products found</h2>
          <p>Try another category or return to the full collection.</p>
          <Link className="button secondary" to="/shop">
            View all products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {visible.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      )}
    </div>
  );
}
