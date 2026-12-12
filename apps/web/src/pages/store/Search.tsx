import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { api } from '../../api';
import { Breadcrumbs, ProductCard, type Product } from '../../shop-ui';

export function SearchResults() {
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const [value, setValue] = useState(query);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setValue(query);
    if (!query) {
      setProducts([]);
      return;
    }
    setLoading(true);
    void api<{ products: Product[] }>(`/api/products?search=${encodeURIComponent(query)}`)
      .then((data) => setProducts(data.products))
      .finally(() => setLoading(false));
  }, [query]);

  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Search' }]} />
      <header className="catalog-head search-head">
        <div>
          <p className="eyebrow">SEARCH</p>
          <h1>Find your next everyday object</h1>
        </div>
      </header>
      <form
        className="search-form"
        onSubmit={(event) => {
          event.preventDefault();
          setParams(value ? { q: value } : {});
        }}
      >
        <SearchIcon size={18} />
        <input
          autoFocus
          aria-label="Search products"
          value={value}
          placeholder="Try “commuter”, “desk” or “lamp”"
          onChange={(event) => setValue(event.target.value)}
        />
        <button className="button primary">Search</button>
      </form>

      {query && (
        <div className="search-summary">
          <div dangerouslySetInnerHTML={{ __html: `Showing results for <strong>${query}</strong>` }} />
          <span>{products.length} matching products</span>
        </div>
      )}

      {loading ? (
        <p className="muted">Searching the collection…</p>
      ) : products.length > 0 ? (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      ) : query ? (
        <div className="empty-inline">
          <h2>No matches for “{query}”</h2>
          <p>Try a broader term, or browse the full collection.</p>
          <Link className="button secondary" to="/shop">
            Shop all products
          </Link>
        </div>
      ) : (
        <div className="empty-inline">
          <h2>Search the collection</h2>
          <p>Products, materials, categories — start typing above.</p>
        </div>
      )}
    </div>
  );
}
