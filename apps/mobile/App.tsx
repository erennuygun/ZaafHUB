import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const API = Platform.OS === 'android' ? 'http://10.0.2.2:8790' : 'http://127.0.0.1:8790';
const PLAYER = 'mobile-shopper';

interface Product {
  id: number;
  slug: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  description: string;
}
interface Challenge {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  points: number;
  solved: boolean;
}
interface Progress {
  solvedCount: number;
  total: number;
  points: number;
  percent: number;
}
interface Line {
  product: Product;
  quantity: number;
}

const money = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / 100);

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(API + path, {
    ...init,
    headers: { 'x-player': PLAYER, 'x-player-name': 'Mobile Shopper', ...(init.headers ?? {}) },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error((data as { message?: string }).message ?? 'Request failed');
  return data as T;
}

function Tab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable style={styles.tab} onPress={onPress}>
      <Text style={[styles.tabText, active && styles.tabActive]}>{label}</Text>
      {active && <View style={styles.tabDot} />}
    </Pressable>
  );
}

export default function App() {
  const [tab, setTab] = useState<'home' | 'shop' | 'bag' | 'account' | 'research'>('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<Product>();
  const [cart, setCart] = useState<Line[]>([]);
  const [progress, setProgress] = useState<Progress>();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<number>();

  useEffect(() => {
    void Promise.all([
      request<{ products: Product[] }>('/api/products?search='),
      request<Progress>('/api/progress'),
      request<{ challenges: Challenge[] }>('/api/catalog'),
    ])
      .then(([catalog, stats, board]) => {
        setProducts(catalog.products);
        setProgress(stats);
        setChallenges(board.challenges.filter((item) => item.category === 'Mobile'));
      })
      .catch((error) => setMessage((error as Error).message))
      .finally(() => setLoading(false));
  }, []);

  function add(product: Product) {
    setCart((current) => {
      const found = current.find((line) => line.product.id === product.id);
      if (found) {
        return current.map((line) =>
          line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...current, { product, quantity: 1 }];
    });
    setMessage(`${product.name} added to your bag.`);
  }

  async function checkout() {
    try {
      const total = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
      const result = await request<{ order: number }>('/api/shop/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          total: total + (total >= 10000 ? 0 : 700),
          shipping: total >= 10000 ? 0 : 700,
          currency: 'USD',
          items: cart.map((line) => ({ id: line.product.id, quantity: line.quantity })),
        }),
      });
      setOrder(result.order);
      setCart([]);
      setTab('home');
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function submitFlag(challenge: Challenge) {
    try {
      const result = await request<{ ok: boolean; points: number }>(`/api/challenges/${challenge.id}/flag`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ flag: flags[challenge.id] }),
      });
      setMessage(result.points ? `Accepted · +${result.points} points` : 'Already submitted.');
      const refreshed = await request<{ challenges: Challenge[] }>('/api/catalog');
      setChallenges(refreshed.challenges.filter((item) => item.category === 'Mobile'));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  function ProductCard({ product }: { product: Product }) {
    return (
      <Pressable
        style={styles.product}
        onPress={() => {
          setSelected(product);
          setTab('shop');
        }}
      >
        <View style={styles.productArt}>
          <Text style={styles.initials}>{product.name.slice(0, 1)}</Text>
        </View>
        <Text style={styles.category}>{product.category}</Text>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.price}>{money(product.price)}</Text>
      </Pressable>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator color="#1f4d38" />
        <Text style={styles.muted}>Loading Northstar Supply…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Northstar</Text>
          <Text style={styles.subbrand}>SUPPLY CO.</Text>
        </View>
        <Pressable onPress={() => setTab('bag')} style={styles.bag}>
          <Text style={styles.bagText}>Bag</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{cart.reduce((sum, line) => sum + line.quantity, 0)}</Text>
          </View>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {message ? <Text style={styles.notice}>{message}</Text> : null}

        {tab === 'home' && (
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>EVERYDAY CARRY</Text>
              <Text style={styles.heroTitle}>Thoughtfully made objects.</Text>
              <Text style={styles.heroCopy}>
                Practical gear for the desk, the commute and the space in between.
              </Text>
              <Pressable style={styles.cta} onPress={() => setTab('shop')}>
                <Text style={styles.ctaText}>Shop the collection</Text>
              </Pressable>
            </View>
            {order ? <Text style={styles.notice}>Order NS-{order} confirmed. Thank you.</Text> : null}
            <Text style={styles.sectionTitle}>Most loved</Text>
            <FlatList
              horizontal
              showsHorizontalScrollIndicator={false}
              data={products.slice(0, 4)}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <View style={styles.horizontalCard}>
                  <ProductCard product={item} />
                </View>
              )}
            />
            <Text style={styles.sectionTitle}>The Northstar promise</Text>
            <Text style={styles.body}>Free shipping over $100 · 30-day returns · lifetime repairs.</Text>
            <Text style={styles.body}>Designed in small batches, built to be repaired, kept for years.</Text>
          </>
        )}

        {tab === 'shop' &&
          (selected ? (
            <>
              <Pressable onPress={() => setSelected(undefined)}>
                <Text style={styles.back}>← Back to shop</Text>
              </Pressable>
              <View style={[styles.productArt, styles.detailArt]}>
                <Text style={styles.detailInitial}>{selected.name.slice(0, 1)}</Text>
              </View>
              <Text style={styles.category}>{selected.category}</Text>
              <Text style={styles.detailName}>{selected.name}</Text>
              <Text style={styles.price}>{money(selected.price)}</Text>
              <Text style={styles.body}>{selected.description}</Text>
              <Pressable style={styles.cta} onPress={() => add(selected)}>
                <Text style={styles.ctaText}>Add to bag</Text>
              </Pressable>
              <Text style={styles.muted}>{selected.stock} in stock · ships in 24 hours</Text>
            </>
          ) : (
            <>
              <Text style={styles.sectionTitle}>All products</Text>
              <FlatList
                data={products}
                numColumns={2}
                scrollEnabled={false}
                keyExtractor={(item) => String(item.id)}
                columnWrapperStyle={styles.columns}
                renderItem={({ item }) => <ProductCard product={item} />}
              />
            </>
          ))}

        {tab === 'bag' && (
          <>
            <Text style={styles.sectionTitle}>Your bag</Text>
            {cart.length === 0 && <Text style={styles.body}>Your bag is empty.</Text>}
            {cart.map((line) => (
              <View style={styles.line} key={line.product.id}>
                <Text style={styles.lineName}>
                  {line.product.name} × {line.quantity}
                </Text>
                <Text style={styles.price}>{money(line.product.price * line.quantity)}</Text>
              </View>
            ))}
            {cart.length > 0 && (
              <>
                <View style={styles.line}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalLabel}>
                    {money(cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0))}
                  </Text>
                </View>
                <Pressable style={styles.cta} onPress={() => void checkout()}>
                  <Text style={styles.ctaText}>Place demo order</Text>
                </Pressable>
              </>
            )}
          </>
        )}

        {tab === 'account' && (
          <>
            <Text style={styles.sectionTitle}>Account</Text>
            <Text style={styles.body}>Guest shopper · mobile-shopper</Text>
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Northstar Research</Text>
              <Text style={styles.body}>
                {progress?.solvedCount ?? 0} of {progress?.total ?? 151} findings · {progress?.points ?? 0}{' '}
                points
              </Text>
              <Pressable style={styles.secondary} onPress={() => setTab('research')}>
                <Text style={styles.secondaryText}>Open research desk</Text>
              </Pressable>
            </View>
            <Text style={styles.body}>Free returns · lifetime repairs · carbon-neutral delivery.</Text>
          </>
        )}

        {tab === 'research' && (
          <>
            <Text style={styles.sectionTitle}>Mobile findings</Text>
            <Text style={styles.body}>Submit flags in the form ZAF&#123;FINDING-ID&#125;. No hints.</Text>
            {challenges.map((challenge) => (
              <View style={styles.panel} key={challenge.id}>
                <Text style={styles.panelTitle}>{challenge.title}</Text>
                <Text style={styles.muted}>
                  {challenge.difficulty} · {challenge.points} pts {challenge.solved ? '· confirmed' : ''}
                </Text>
                <View style={styles.flagRow}>
                  <TextInput
                    style={styles.flagInput}
                    placeholder="ZAF{...}"
                    autoCapitalize="characters"
                    value={flags[challenge.id] ?? ''}
                    onChangeText={(value) => setFlags((current) => ({ ...current, [challenge.id]: value }))}
                  />
                  <Pressable style={styles.secondary} onPress={() => void submitFlag(challenge)}>
                    <Text style={styles.secondaryText}>Submit</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <View style={styles.tabs}>
        {(
          [
            ['home', 'Home'],
            ['shop', 'Shop'],
            ['bag', 'Bag'],
            ['account', 'Account'],
          ] as const
        ).map(([key, label]) => (
          <Tab
            key={key}
            label={label}
            active={tab === key || (tab === 'research' && key === 'account')}
            onPress={() => setTab(key)}
          />
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f8f6f0' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8f6f0', gap: 8 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#dcdcd2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8f6f0',
  },
  brand: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 25, color: '#1d2a22' },
  subbrand: { fontSize: 8, letterSpacing: 3, color: '#66736a' },
  bag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bagText: { fontSize: 12, fontWeight: '600', color: '#1d2a22' },
  badge: {
    backgroundColor: '#b05f3d',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 9 },
  content: { padding: 20, paddingBottom: 40, gap: 10 },
  hero: { backgroundColor: '#1f4d38', padding: 24, marginBottom: 8 },
  eyebrow: { color: '#a9c9b5', fontSize: 9, letterSpacing: 2, marginBottom: 8 },
  heroTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    color: '#f8f6f0',
    fontSize: 37,
    lineHeight: 41,
  },
  heroCopy: { color: '#c8dbcf', marginTop: 10, fontSize: 13, lineHeight: 20 },
  cta: { backgroundColor: '#f8f6f0', padding: 13, alignItems: 'center', marginTop: 18 },
  ctaText: { color: '#1f4d38', fontWeight: '700', fontSize: 12 },
  sectionTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 26,
    color: '#1d2a22',
    marginTop: 18,
    marginBottom: 4,
  },
  body: { color: '#66736a', fontSize: 13, lineHeight: 20 },
  muted: { color: '#66736a', fontSize: 11 },
  notice: { backgroundColor: '#dfe9dc', padding: 10, color: '#2c5a3c', fontSize: 11 },
  horizontalCard: { width: 160, marginRight: 12 },
  columns: { gap: 12 },
  product: { width: 160, marginBottom: 18 },
  productArt: { height: 130, backgroundColor: '#e6ece2', alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 54, color: '#345245' },
  detailArt: { height: 260, marginVertical: 12 },
  detailInitial: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 100, color: '#345245' },
  category: { fontSize: 8, letterSpacing: 1.5, color: '#66736a', marginTop: 6, textTransform: 'uppercase' },
  productName: { fontSize: 13, fontWeight: '600', color: '#1d2a22' },
  detailName: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 32,
    color: '#1d2a22',
    marginVertical: 6,
  },
  price: { fontSize: 12, color: '#1d2a22', marginVertical: 3 },
  back: { color: '#66736a', fontSize: 12, marginBottom: 6 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#dcdcd2',
    paddingVertical: 10,
  },
  lineName: { fontSize: 13, color: '#1d2a22' },
  totalLabel: { fontSize: 14, fontWeight: '700', color: '#1d2a22' },
  panel: { borderWidth: 1, borderColor: '#dcdcd2', backgroundColor: '#fffdf8', padding: 14, gap: 5 },
  panelTitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 19, color: '#1d2a22' },
  secondary: {
    borderWidth: 1,
    borderColor: '#1d2a22',
    paddingVertical: 9,
    paddingHorizontal: 12,
    alignSelf: 'flex-start',
  },
  secondaryText: { fontSize: 11, fontWeight: '600', color: '#1d2a22' },
  flagRow: { flexDirection: 'row', gap: 7, marginTop: 5 },
  flagInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#dcdcd2',
    padding: 7,
    fontSize: 11,
    backgroundColor: '#fff',
  },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#dcdcd2', backgroundColor: '#f8f6f0' },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 11 },
  tabText: { fontSize: 11, color: '#66736a' },
  tabActive: { color: '#1f4d38', fontWeight: '700' },
  tabDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#1f4d38', marginTop: 3 },
});
