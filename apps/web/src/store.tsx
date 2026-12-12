import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export interface CartLine {
  id: number;
  slug: string;
  name: string;
  price: number;
  quantity: number;
}

export interface SessionUser {
  id: number;
  username: string;
  role: string;
}

interface Toast {
  id: number;
  message: string;
  kind: 'success' | 'error' | 'info';
}

interface StoreValue {
  cart: CartLine[];
  cartCount: number;
  subtotal: number;
  session?: SessionUser;
  toast?: Toast;
  addToCart(product: Omit<CartLine, 'quantity'>, quantity?: number): void;
  setQuantity(id: number, quantity: number): void;
  removeFromCart(id: number): void;
  clearCart(): void;
  signIn(user: SessionUser): void;
  signOut(): void;
  notify(message: string, kind?: Toast['kind']): void;
}

const StoreContext = createContext<StoreValue | undefined>(undefined);
const CART_KEY = 'northstar.cart.v1';
const SESSION_KEY = 'northstar.session.v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>(() => readJson(CART_KEY, []));
  const [session, setSession] = useState<SessionUser | undefined>(() =>
    readJson<SessionUser | undefined>(SESSION_KEY, undefined),
  );
  const [toast, setToast] = useState<Toast>();

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((message: string, kind: Toast['kind'] = 'success') => {
    setToast({ id: Date.now(), message, kind });
  }, []);

  const value = useMemo<StoreValue>(() => {
    const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
    return {
      cart,
      cartCount: cart.reduce((sum, line) => sum + line.quantity, 0),
      subtotal,
      session,
      toast,
      notify,
      addToCart(product, quantity = 1) {
        setCart((current) => {
          const existing = current.find((line) => line.id === product.id);
          if (existing) {
            return current.map((line) =>
              line.id === product.id ? { ...line, quantity: line.quantity + quantity } : line,
            );
          }
          return [...current, { ...product, quantity }];
        });
        notify(`${product.name} added to your bag.`);
      },
      setQuantity(id, quantity) {
        setCart((current) =>
          quantity <= 0
            ? current.filter((line) => line.id !== id)
            : current.map((line) => (line.id === id ? { ...line, quantity } : line)),
        );
      },
      removeFromCart(id) {
        setCart((current) => current.filter((line) => line.id !== id));
      },
      clearCart() {
        setCart([]);
      },
      signIn(user) {
        setSession(user);
        notify(`Welcome back, ${user.username}.`);
      },
      signOut() {
        setSession(undefined);
        notify('You have been signed out.', 'info');
      },
    };
  }, [cart, session, toast, notify]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}
