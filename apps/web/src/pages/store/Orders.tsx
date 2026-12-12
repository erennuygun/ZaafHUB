import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Package, Search } from 'lucide-react';
import { api } from '../../api';
import { Breadcrumbs, money, type Product } from '../../shop-ui';
import { useStore } from '../../store';

interface Order {
  id: number;
  user: number;
  product: number;
  quantity: number;
  total: number;
  address: string;
  status: string;
}

const STATUS_COPY: Record<string, string> = {
  delivered: 'Delivered',
  shipped: 'On its way',
  processing: 'Preparing your order',
  paid: 'Confirmed',
};

export function Orders() {
  const { session } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [lookup, setLookup] = useState('');

  useEffect(() => {
    void api<{ orders: Order[] }>('/api/account/orders').then((data) => setOrders(data.orders));
  }, []);

  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Orders' }]} />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">ORDER HISTORY</p>
          <h1>Your orders</h1>
          <p>Track a delivery or revisit something you have bought before.</p>
        </div>
        <form
          className="order-lookup"
          onSubmit={(event) => {
            event.preventDefault();
            if (lookup.trim()) window.location.hash = `/orders/${encodeURIComponent(lookup.trim())}`;
          }}
        >
          <Search size={14} />
          <input
            aria-label="Order number"
            placeholder="Order number"
            value={lookup}
            onChange={(event) => setLookup(event.target.value)}
          />
          <button className="button secondary small">Track</button>
        </form>
      </header>

      {!session && (
        <div className="inline-notice">
          Showing demo orders. <Link to="/login">Sign in</Link> to see your own.
        </div>
      )}

      <div className="order-list">
        {orders.map((order) => (
          <Link className="order-card" to={`/orders/${order.id}`} key={order.id}>
            <div className="order-icon">
              <Package size={19} />
            </div>
            <div>
              <strong>Order NS-{order.id}</strong>
              <small>
                {STATUS_COPY[order.status] ?? order.status} · {order.quantity} item
                {order.quantity === 1 ? '' : 's'}
              </small>
            </div>
            <span className="order-total">{money(order.total)}</span>
            <ArrowRight size={15} />
          </Link>
        ))}
        {orders.length === 0 && <p className="muted">No orders yet.</p>}
      </div>
    </div>
  );
}

export function OrderDetail() {
  const { id = '' } = useParams();
  const [order, setOrder] = useState<Order>();
  const [product, setProduct] = useState<Product>();
  const [error, setError] = useState('');

  useEffect(() => {
    void api<{ order: Order }>(`/api/orders/${encodeURIComponent(id)}`)
      .then(async (data) => {
        setOrder(data.order);
        const products = await api<{ products: Product[] }>('/api/products?search=');
        setProduct(products.products.find((item) => item.id === data.order.product));
      })
      .catch((reason) => setError((reason as Error).message));
  }, [id]);

  if (error) {
    return (
      <div className="page-wrap empty-inline">
        <h1>Order not found</h1>
        <p>{error}</p>
        <Link className="button secondary" to="/orders">
          Back to orders
        </Link>
      </div>
    );
  }
  if (!order) return <div className="page-wrap muted">Loading order…</div>;

  return (
    <div className="page-wrap">
      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Orders', to: '/orders' }, { label: `NS-${order.id}` }]}
      />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">ORDER NS-{order.id}</p>
          <h1>{STATUS_COPY[order.status] ?? order.status}</h1>
          <p>Shipping to {order.address}</p>
        </div>
        <span className="status-pill">{order.status}</span>
      </header>
      <div className="order-detail-grid">
        <section className="form-card">
          <h2>Items</h2>
          <div className="mini-line">
            <span>
              {product?.name ?? `Product #${order.product}`} × {order.quantity}
            </span>
            <strong>{money(order.total)}</strong>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>{money(order.total)}</strong>
          </div>
        </section>
        <section className="form-card">
          <h2>Delivery</h2>
          <p className="muted">{order.address}</p>
          <p className="muted">Standard delivery · 2–4 business days</p>
          <Link className="button secondary small" to="/shop">
            Buy it again
          </Link>
        </section>
      </div>
    </div>
  );
}
