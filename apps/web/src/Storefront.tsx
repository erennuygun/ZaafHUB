import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Package, ShoppingBag } from 'lucide-react';
import { Notice } from './components';

const PRODUCTS = [
  {
    id: 'commuter-pack',
    name: 'Commuter Pack',
    category: 'Carry',
    price: 8900,
    image: 0,
    description: 'A structured everyday backpack with a padded laptop compartment.',
  },
  {
    id: 'mechanical-keyboard',
    name: 'Compact Mechanical Keyboard',
    category: 'Desk',
    price: 11900,
    image: 1,
    description: 'A compact keyboard with tactile switches and a warm ivory finish.',
  },
  {
    id: 'wireless-headphones',
    name: 'Over-Ear Headphones',
    category: 'Audio',
    price: 14900,
    image: 2,
    description: 'Graphite wireless headphones with soft, replaceable ear cushions.',
  },
  {
    id: 'steel-bottle',
    name: 'Insulated Steel Bottle',
    category: 'Carry',
    price: 3200,
    image: 3,
    description: 'A matte sage insulated bottle for commutes and long workdays.',
  },
  {
    id: 'laptop-stand',
    name: 'Aluminum Laptop Stand',
    category: 'Desk',
    price: 5400,
    image: 4,
    description: 'A brushed aluminum stand with an adjustable angle and compact fold.',
  },
  {
    id: 'desk-lamp',
    name: 'Ceramic Desk Lamp',
    category: 'Desk',
    price: 7800,
    image: 5,
    description: 'A warm desk light with an off-white ceramic base and a cone shade.',
  },
] as const;

type Product = (typeof PRODUCTS)[number];
type Address = { id: string; name: string; street: string; city: string; postal: string };
type Line = { product: Product; quantity: number };
type Order = { id: string; date: string; address: Address; items: { id: string; quantity: number }[] };
type ShopState = { cart: Record<string, number>; addresses: Address[]; orders: Order[] };
const EMPTY: ShopState = {
  cart: {},
  addresses: [
    { id: 'sample', name: 'Taylor Morgan', street: '24 Demo Avenue', city: 'Northstar', postal: '00000' },
  ],
  orders: [],
};
const STORAGE = 'zaafhub.storefront.v1';
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const price = (amount: number) => usd.format(amount / 100);
const shipping = 700;

function loadShop(): ShopState {
  try {
    const saved = localStorage.getItem(STORAGE);
    return saved ? { ...EMPTY, ...JSON.parse(saved) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function ProductPhoto({ product }: { product: Product }) {
  return <div className={`product-photo photo-${product.image}`} role="img" aria-label={product.name} />;
}

function mapLines(cart: Record<string, number>): Line[] {
  return PRODUCTS.filter((product) => cart[product.id] > 0).map((product) => ({
    product,
    quantity: cart[product.id],
  }));
}

function Header({ title, children }: { title: string; children: string }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  );
}

export function Storefront({ path }: { path: string }) {
  const [state, setState] = useState(loadShop);
  const [category, setCategory] = useState('All products');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [addressId, setAddressId] = useState('');
  const [lastOrder, setLastOrder] = useState<string>();
  const lines = mapLines(state.cart);
  const subtotal = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  const selectedAddress = state.addresses.find((address) => address.id === addressId) ?? state.addresses[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(state));
    } catch {
      // The store still works for the current session when browser storage is unavailable.
    }
  }, [state]);

  useEffect(() => setMessage(''), [path]);

  function changeQuantity(product: Product, amount: number) {
    if (!Number.isInteger(amount) || amount < 0 || amount > 99) return;
    setState((current) => ({ ...current, cart: { ...current.cart, [product.id]: amount } }));
  }

  function add(product: Product) {
    setLastOrder(undefined);
    setState((current) => ({
      ...current,
      cart: { ...current.cart, [product.id]: Math.min(99, (current.cart[product.id] ?? 0) + 1) },
    }));
    setMessage(`${product.name} added to your cart.`);
  }

  function placeOrder() {
    if (!lines.length || !selectedAddress) return;
    const order: Order = {
      id: `NS-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      date: new Date().toISOString(),
      address: { ...selectedAddress },
      items: lines.map((line) => ({ id: line.product.id, quantity: line.quantity })),
    };
    setState((current) => ({ ...current, cart: {}, orders: [order, ...current.orders] }));
    setLastOrder(order.id);
  }

  if (path === '/') {
    const visible = PRODUCTS.filter(
      (product) =>
        (category === 'All products' || product.category === category) &&
        product.name.toLowerCase().includes(search.toLowerCase().trim()),
    );
    return (
      <>
        <div className="shop-hero">
          <div className="shop-hero-copy">
            <p className="banner-label">NORTHSTAR SUPPLY</p>
            <h1>Essentials for the way you work.</h1>
            <p>Shop practical gear for your desk, daily commute and workspace.</p>
            <a href="#/product/commuter-pack" className="btn primary">
              View Commuter Pack <ArrowRight size={16} />
            </a>
          </div>
          <ProductPhoto product={PRODUCTS[0]} />
        </div>
        <div className="section-heading">
          <h2>Shop the collection</h2>
          <a href="#/cart">
            View cart <ShoppingBag size={15} />
          </a>
        </div>
        <div className="filters">
          <input
            aria-label="Search products"
            value={search}
            placeholder="Search products"
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label="Product category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {['All products', 'Carry', 'Desk', 'Audio'].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        {message && <Notice kind="success">{message}</Notice>}
        <div className="product-grid">
          {visible.map((product) => (
            <article key={product.id} className="product-card">
              <a href={`#/product/${product.id}`}>
                <ProductPhoto product={product} />
                <h3>{product.name}</h3>
              </a>
              <div className="product-meta">
                <span>{price(product.price)}</span>
                <button
                  className="btn secondary"
                  onClick={() => add(product)}
                  aria-label={`Add ${product.name} to cart`}
                >
                  Add to cart
                </button>
              </div>
            </article>
          ))}
        </div>
        {!visible.length && <Notice>No matching products.</Notice>}
        <a className="service-link" href="#/workspace/documents">
          Catalog service activity <ArrowRight size={14} />
        </a>
      </>
    );
  }

  if (path.startsWith('/product/')) {
    const product = PRODUCTS.find((item) => item.id === path.slice('/product/'.length));
    if (!product) return <Notice kind="error">Product not found.</Notice>;
    return (
      <>
        <a className="backlink" href="#/">
          <ArrowLeft size={16} /> Shop
        </a>
        <div className="product-detail">
          <ProductPhoto product={product} />
          <section>
            <p className="banner-label">{product.category}</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <h2>{price(product.price)}</h2>
            <button className="btn primary" onClick={() => add(product)}>
              Add to cart <ShoppingBag size={16} />
            </button>
            {message && (
              <Notice kind="success">
                {message} <a href="#/cart">View cart →</a>
              </Notice>
            )}
            <a className="service-link" href="#/workspace/documents">
              Product service activity <ArrowRight size={14} />
            </a>
          </section>
        </div>
      </>
    );
  }

  if (path === '/account') {
    return (
      <>
        <Header title="Account">Manage shipping addresses for your demo orders.</Header>
        <section className="panel spacious">
          <h2>Saved addresses</h2>
          <div className="address-list">
            {state.addresses.map((address) => (
              <address key={address.id}>
                <strong>{address.name}</strong>
                <br />
                {address.street}
                <br />
                {address.city}, {address.postal}
              </address>
            ))}
          </div>
          <form
            className="address-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const values = new FormData(form);
              const inputs = ['name', 'street', 'city', 'postal'].map((key) =>
                String(values.get(key) ?? '').trim(),
              );
              if (inputs.some((value) => !value)) {
                setMessage('Complete all address fields.');
                return;
              }
              const [name, street, city, postal] = inputs;
              setState((current) => ({
                ...current,
                addresses: [...current.addresses, { id: crypto.randomUUID(), name, street, city, postal }],
              }));
              setMessage('Address saved.');
              form.reset();
            }}
          >
            <h2>Add an address</h2>
            <p>Use fictional shipping details for this demo.</p>
            <div className="form-grid">
              {[
                ['name', 'Full name'],
                ['street', 'Street address'],
                ['city', 'City'],
                ['postal', 'Postal code'],
              ].map(([name, label]) => (
                <label key={name}>
                  {label}
                  <input name={name} required maxLength={100} autoComplete="off" />
                </label>
              ))}
            </div>
            <button className="btn primary">Save address</button>
          </form>
          {message && <Notice>{message}</Notice>}
        </section>
        <a className="service-link" href="#/workspace/accounts">
          Account activity <ArrowRight size={14} />
        </a>
      </>
    );
  }

  if (path === '/orders' || path.startsWith('/orders/')) {
    const order = state.orders.find((item) => item.id === path.slice('/orders/'.length));
    if (order) {
      const ordered = mapLines(Object.fromEntries(order.items.map((item) => [item.id, item.quantity])));
      return (
        <>
          <a className="backlink" href="#/orders">
            <ArrowLeft size={16} /> Order history
          </a>
          <Header title={order.id}>Demo order confirmed</Header>
          <section className="panel spacious">
            <h2>Shipping details</h2>
            <p>
              {order.address.name} · {order.address.street}, {order.address.city} {order.address.postal}
            </p>
            <OrderLines lines={ordered} />
            <div className="order-total">
              <span>Total</span>
              <strong>
                {price(ordered.reduce((sum, line) => sum + line.product.price * line.quantity, shipping))}
              </strong>
            </div>
          </section>
          <a className="service-link" href="#/workspace/billing">
            Order activity <ArrowRight size={14} />
          </a>
        </>
      );
    }
    return (
      <>
        <Header title="Orders">Review your local demo order history.</Header>
        {state.orders.length ? (
          <section className="panel spacious">
            <ul className="activity-list">
              {state.orders.map((item) => (
                <li key={item.id}>
                  <a href={`#/orders/${item.id}`}>
                    <span>{item.id}</span>
                    <span>
                      Confirmed · {new Date(item.date).toLocaleDateString('en-US')} <ArrowRight size={14} />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="panel spacious">
            <Package size={24} />
            <h2>No orders yet</h2>
            <a className="btn secondary" href="#/">
              Browse products
            </a>
          </section>
        )}
        <a className="service-link" href="#/workspace/billing">
          Order activity <ArrowRight size={14} />
        </a>
      </>
    );
  }

  if (path === '/checkout') {
    return (
      <>
        <Header title="Checkout">Review delivery details and place a demo order.</Header>
        {lastOrder ? (
          <Notice kind="success">
            Order confirmed. <a href={`#/orders/${lastOrder}`}>View order {lastOrder} →</a>
          </Notice>
        ) : !lines.length ? (
          <Notice>
            Your cart is empty. <a href="#/">Continue shopping</a>
          </Notice>
        ) : (
          <div className="checkout-grid">
            <section className="panel spacious">
              <h2>Shipping address</h2>
              <label htmlFor="shipping-address">Select a saved address</label>
              <select
                id="shipping-address"
                value={selectedAddress?.id ?? ''}
                onChange={(event) => setAddressId(event.target.value)}
              >
                {state.addresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.name} · {address.street}
                  </option>
                ))}
              </select>
              {selectedAddress && (
                <p>
                  {selectedAddress.city}, {selectedAddress.postal}
                </p>
              )}
              <a className="service-link" href="#/account">
                Manage addresses <ArrowRight size={14} />
              </a>
            </section>
            <section className="panel spacious">
              <h2>Order summary</h2>
              <OrderLines lines={lines} />
              <div className="order-total">
                <span>Shipping</span>
                <span>{price(shipping)}</span>
              </div>
              <div className="order-total">
                <strong>Total</strong>
                <strong>{price(subtotal + shipping)}</strong>
              </div>
              <p>Demo checkout. No payment is collected.</p>
              <button className="btn primary" disabled={!selectedAddress} onClick={placeOrder}>
                Place demo order
              </button>
            </section>
          </div>
        )}
        <a className="service-link" href="#/workspace/billing">
          Checkout activity <ArrowRight size={14} />
        </a>
      </>
    );
  }

  return (
    <>
      <Header title="Cart">Review your items before checkout.</Header>
      {lines.length ? (
        <section className="panel spacious">
          {lines.map(({ product, quantity }) => (
            <div className="cart-line" key={product.id}>
              <ProductPhoto product={product} />
              <div>
                <a href={`#/product/${product.id}`}>{product.name}</a>
                <p>{price(product.price)} each</p>
              </div>
              <label>
                Qty{' '}
                <input
                  aria-label={`Quantity for ${product.name}`}
                  type="number"
                  min={1}
                  max={99}
                  value={quantity}
                  onChange={(event) => {
                    if (event.target.valueAsNumber >= 1) changeQuantity(product, event.target.valueAsNumber);
                  }}
                />
              </label>
              <strong>{price(product.price * quantity)}</strong>
              <button
                className="btn ghost"
                onClick={() => changeQuantity(product, 0)}
                aria-label={`Remove ${product.name}`}
              >
                Remove
              </button>
            </div>
          ))}
          <div className="order-total">
            <strong>Subtotal</strong>
            <strong>{price(subtotal)}</strong>
          </div>
          <a className="btn primary" href="#/checkout">
            Checkout <ArrowRight size={16} />
          </a>
        </section>
      ) : (
        <section className="panel spacious">
          <ShoppingBag size={24} />
          <h2>Your cart is empty</h2>
          <a className="btn secondary" href="#/">
            Continue shopping
          </a>
        </section>
      )}
      <a className="service-link" href="#/workspace/billing">
        Cart activity <ArrowRight size={14} />
      </a>
    </>
  );
}

function OrderLines({ lines }: { lines: Line[] }) {
  return (
    <ul className="order-lines">
      {lines.map(({ product, quantity }) => (
        <li key={product.id}>
          <span>
            {product.name} × {quantity}
          </span>
          <strong>{price(product.price * quantity)}</strong>
        </li>
      ))}
    </ul>
  );
}
