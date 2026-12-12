import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, CreditCard, Lock, PackageCheck } from 'lucide-react';
import { post } from '../../api';
import { Breadcrumbs, money } from '../../shop-ui';
import { useStore } from '../../store';

export function Checkout() {
  const { cart, subtotal, session, clearCart, notify } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: session ? `${session.username}@example.com` : 'demo@example.com',
    name: session?.username ?? 'Demo Shopper',
    street: '24 Demo Avenue',
    city: 'Northstar',
    postal: '00000',
    country: 'United States',
  });
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<{ order: number; total: number }>();
  const shipping = shippingMethod === 'express' ? 1500 : subtotal >= 10000 ? 0 : 700;
  const total = subtotal + shipping;

  async function placeOrder() {
    setBusy(true);
    try {
      const result = await post<{ order: number; total: number }>('/api/shop/checkout', {
        email: form.email,
        name: form.name,
        address: `${form.street}, ${form.city} ${form.postal}, ${form.country}`,
        items: cart.map((line) => ({ id: line.id, quantity: line.quantity, price: line.price })),
        total,
        shipping,
        currency: 'USD',
        quantity: cart.reduce((sum, line) => sum + line.quantity, 0),
      });
      setConfirmation(result);
      clearCart();
      notify('Order placed. A confirmation e-mail is on its way.');
    } catch (reason) {
      notify((reason as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (confirmation) {
    return (
      <div className="page-wrap">
        <div className="empty-inline tall">
          <PackageCheck size={34} />
          <p className="eyebrow">ORDER CONFIRMED</p>
          <h1>Thank you, {form.name.split(' ')[0]}.</h1>
          <p>
            Order <strong>NS-{confirmation.order}</strong> is confirmed. We will send tracking details to{' '}
            {form.email}.
          </p>
          <div className="confirmation-actions">
            <Link className="button primary" to={`/orders/${confirmation.order}`}>
              View order
            </Link>
            <Link className="button secondary" to="/shop">
              Continue shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="page-wrap empty-inline">
        <h1>Your bag is empty</h1>
        <p>Add an item before checking out.</p>
        <Link className="button primary" to="/shop">
          Shop the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <Breadcrumbs
        items={[{ label: 'Home', to: '/' }, { label: 'Bag', to: '/cart' }, { label: 'Checkout' }]}
      />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">CHECKOUT</p>
          <h1>Almost yours</h1>
          <p>Demo checkout — no payment details are collected or stored.</p>
        </div>
        <span className="secure-note">
          <Lock size={14} /> Secure demo checkout
        </span>
      </header>

      <form
        className="checkout-layout"
        onSubmit={(event) => {
          event.preventDefault();
          void placeOrder();
        }}
      >
        <div className="checkout-forms">
          <section className="form-card">
            <h2>Contact</h2>
            <label>
              Email address
              <input
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
          </section>

          <section className="form-card">
            <h2>Shipping address</h2>
            <div className="form-grid">
              <label className="full">
                Full name
                <input
                  required
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="full">
                Street address
                <input
                  required
                  value={form.street}
                  onChange={(event) => setForm({ ...form, street: event.target.value })}
                />
              </label>
              <label>
                City
                <input
                  required
                  value={form.city}
                  onChange={(event) => setForm({ ...form, city: event.target.value })}
                />
              </label>
              <label>
                Postal code
                <input
                  required
                  value={form.postal}
                  onChange={(event) => setForm({ ...form, postal: event.target.value })}
                />
              </label>
              <label className="full">
                Country
                <select
                  value={form.country}
                  onChange={(event) => setForm({ ...form, country: event.target.value })}
                >
                  <option>United States</option>
                  <option>United Kingdom</option>
                  <option>Germany</option>
                  <option>Türkiye</option>
                </select>
              </label>
            </div>
          </section>

          <section className="form-card">
            <h2>Delivery</h2>
            <label className="radio-card">
              <input
                type="radio"
                name="shipping"
                checked={shippingMethod === 'standard'}
                onChange={() => setShippingMethod('standard')}
              />
              <span>
                <strong>Standard delivery</strong>
                <small>2–4 business days · {subtotal >= 10000 ? 'Free' : money(700)}</small>
              </span>
            </label>
            <label className="radio-card">
              <input
                type="radio"
                name="shipping"
                checked={shippingMethod === 'express'}
                onChange={() => setShippingMethod('express')}
              />
              <span>
                <strong>Express delivery</strong>
                <small>Next business day · {money(1500)}</small>
              </span>
            </label>
          </section>

          <section className="form-card">
            <h2>Payment</h2>
            <div className="payment-placeholder">
              <CreditCard size={18} />
              <span>
                <strong>Demo payment</strong>
                <small>No card required. Click “Place order” to complete.</small>
              </span>
              <Check size={16} />
            </div>
          </section>
        </div>

        <aside className="summary-card">
          <h2>Your order</h2>
          {cart.map((line) => (
            <div className="mini-line" key={line.id}>
              <span>
                {line.name} × {line.quantity}
              </span>
              <strong>{money(line.price * line.quantity)}</strong>
            </div>
          ))}
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'Free' : money(shipping)}</span>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <button className="button primary wide" disabled={busy}>
            {busy ? 'Placing order…' : 'Place order'}
          </button>
          <p className="muted small">
            By placing this order you agree to the demo terms and the return policy.
          </p>
        </aside>
      </form>
    </div>
  );
}
