import {
  Backpack,
  CupSoda,
  Headphones,
  Keyboard,
  LampDesk,
  Laptop,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  adminNote?: string;
}

export interface Review {
  id: string;
  author: string;
  body: string;
  product: number;
  format: string;
  at?: number;
}

const ICONS: Record<string, LucideIcon> = {
  'commuter-pack': Backpack,
  'mechanical-keyboard': Keyboard,
  'wireless-headphones': Headphones,
  'steel-bottle': CupSoda,
  'laptop-stand': Laptop,
  'desk-lamp': LampDesk,
};

export const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (amount: number) => usd.format(amount / 100);

export function ProductArt({
  product,
  large = false,
}: {
  product: Pick<Product, 'slug' | 'name' | 'id'>;
  large?: boolean;
}) {
  const Icon = ICONS[product.slug] ?? Backpack;
  return (
    <div
      className={`product-art tone-${(product.id % 6) + 1} ${large ? 'large' : ''}`}
      aria-label={product.name}
    >
      <span className="art-ring" />
      <Icon size={large ? 92 : 46} strokeWidth={1.2} />
    </div>
  );
}

export function Stars({ value = 4.6, count }: { value?: number; count?: number }) {
  return (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((index) => (
        <Star key={index} size={12} fill={index < Math.round(value) ? 'currentColor' : 'none'} />
      ))}
      {count !== undefined && <small>({count})</small>}
    </span>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <Link to={`/product/${product.slug}`} className="product-link">
        <ProductArt product={product} />
        <div className="product-info">
          <span className="product-category">{product.category}</span>
          <h3>{product.name}</h3>
          <p>{product.description}</p>
          <div className="product-bottom">
            <strong>{money(product.price)}</strong>
            <Stars value={4.4} count={18 + ((product.id * 7) % 40)} />
          </div>
        </div>
      </Link>
    </article>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`}>
          {item.to ? <Link to={item.to}>{item.label}</Link> : item.label}
          {index < items.length - 1 && <b>/</b>}
        </span>
      ))}
    </nav>
  );
}

export function QuantityInput({
  value,
  onChange,
  max = 99,
}: {
  value: number;
  onChange: (value: number) => void;
  max?: number;
}) {
  return (
    <div className="quantity">
      <button aria-label="Decrease quantity" onClick={() => onChange(Math.max(1, value - 1))}>
        −
      </button>
      <input
        aria-label="Quantity"
        type="number"
        min={1}
        max={max}
        value={value}
        onChange={(event) => {
          const next = event.target.valueAsNumber;
          if (Number.isFinite(next) && next > 0) onChange(Math.min(max, Math.floor(next)));
        }}
      />
      <button aria-label="Increase quantity" onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  );
}
