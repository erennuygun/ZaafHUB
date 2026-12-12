import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react';
import { post } from '../../api';
import { Breadcrumbs, money, ProductArt } from '../../shop-ui';
import { useStore } from '../../store';

export function Cart() {
  const { cart, subtotal, setQuantity, removeFromCart, notify } = useStore();
  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const shipping = subtotal === 0 || subtotal >= 10000 ? 0 : 700;
  const total = Math.max(0, subtotal - discount + shipping);

  async function applyCoupon() {
    if (!coupon.trim()) return;
    try {
      const result = await post<{ discount: number; stacked: boolean }>('/api/shop/coupons', {
        codes: [coupon.trim()],
        player: 'storefront',
      });
      setDiscount(result.discount * 100);
      notify(`Coupon applied: ${money(result.discount * 100)} off.`);
    } catch (reason) {
      notify((reason as Error).message, 'error');
    }
  }

  if (cart.length === 0) {
    return (
      <div className="page-wrap">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Bag' }]} />
        <div className="empty-inline tall">
          <ShoppingBag size={30} />
          <h1>Your bag is empty</h1>
          <p>Start with the objects our customers reach for most.</p>
          <Link className="button primary" to="/shop">
            Shop the collection <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Bag' }]} />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">YOUR BAG</p>
          <h1>
            {cart.length} item{cart.length === 1 ? '' : 's'}
          </h1>
        </div>
        <Link className="text-link" to="/shop">
          Continue shopping
        </Link>
      </header>

      <div className="cart-layout">
        <section className="cart-lines">
          {cart.map((line) => (
            <article className="cart-line" key={line.id}>
              <ProductArt product={line} />
              <div className="cart-line-info">
                <span className="product-category">Northstar Supply</span>
                <h3>{line.name}</h3>
                <small>{money(line.price)} each</small>
                <div className="cart-line-actions">
                  <div className="quantity small">
                    <button
                      aria-label={`Decrease ${line.name}`}
                      onClick={() => setQuantity(line.id, line.quantity - 1)}
                    >
                      −
                    </button>
                    <input
                      aria-label={`Quantity for ${line.name}`}
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(event) => setQuantity(line.id, event.target.valueAsNumber || 1)}
                    />
                    <button
                      aria-label={`Increase ${line.name}`}
                      onClick={() => setQuantity(line.id, line.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button className="link-button" onClick={() => removeFromCart(line.id)}>
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
              <strong>{money(line.price * line.quantity)}</strong>
            </article>
          ))}
        </section>

        <aside className="summary-card">
          <h2>Order summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{shipping === 0 ? 'Free' : money(shipping)}</span>
          </div>
          {discount > 0 && (
            <div className="summary-row discount">
              <span>Discount</span>
              <span>−{money(discount)}</span>
            </div>
          )}
          <div className="coupon-row">
            <input
              aria-label="Promo code"
              placeholder="Promo code"
              value={coupon}
              onChange={(event) => setCoupon(event.target.value)}
            />
            <button className="button secondary small" onClick={() => void applyCoupon()}>
              Apply
            </button>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>{money(total)}</strong>
          </div>
          <p className="muted small">Taxes calculated at checkout. Demo store — no payment is collected.</p>
          <Link className="button primary wide" to="/checkout">
            Checkout <ArrowRight size={15} />
          </Link>
          <div className="summary-badges">
            <span>Free returns</span>
            <span>Secure checkout</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
