import { useEffect, useState } from 'react';
import {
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
import * as SecureStore from 'expo-secure-store';
import { type Answer, type Catalog, type Task } from '@zaafhub/shared';

const STORAGE_KEY = 'zaafhub.training.device';
type Connection = { url: string; token: string };

function localUrl(value: string) {
  const url = new URL(value.trim());
  const local =
    /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(
      url.hostname,
    );
  if (
    !local ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  ) {
    throw new Error('Enter a local server origin.');
  }
  return url.origin;
}

async function request<T>(url: string, path: string, token?: string, body?: unknown): Promise<T> {
  const response = await fetch(url + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message ?? 'The request failed.');
  return result as T;
}

function Button({
  title,
  onPress,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled]}
      onPress={onPress}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  );
}

export default function App() {
  const [connection, setConnection] = useState<Connection>();
  const [address, setAddress] = useState(
    Platform.OS === 'android' ? 'http://10.0.2.2:8790' : 'http://127.0.0.1:8790',
  );
  const [code, setCode] = useState('');
  const [catalog, setCatalog] = useState<Catalog>();
  const [task, setTask] = useState<Task>();
  const [choice, setChoice] = useState<number>();
  const [result, setResult] = useState<Answer>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  async function refresh(current: Connection) {
    setCatalog(await request<Catalog>(current.url, '/api/mobile/catalog', current.token));
  }

  function action(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    void work()
      .catch((error) => setError((error as Error).message))
      .finally(() => setBusy(false));
  }

  useEffect(() => {
    action(async () => {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved) {
        const current = JSON.parse(saved) as Connection;
        setConnection(current);
        await refresh(current);
      }
    });
  }, []);

  async function pair() {
    const url = localUrl(address);
    const { token } = await request<{ token: string }>(url, '/api/device/pair', undefined, { code });
    const current = { url, token };
    await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(current));
    setConnection(current);
    setCode('');
    await refresh(current);
  }

  async function disconnect() {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
    setConnection(undefined);
    setCatalog(undefined);
    setTask(undefined);
  }

  async function submit() {
    if (!task || !connection || choice === undefined) return;
    const received = await request<Answer>(connection.url, `/api/tasks/${task.id}/answer`, connection.token, {
      choice,
    });
    setResult(received);
    setCatalog((current) => current && { ...current, findings: received.findings });
    if (received.correct) {
      await refresh(connection);
    }
  }

  const done = new Set(catalog?.findings.map((item) => item.taskId));
  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>ZaafHUB</Text>
        {!connection ? (
          <>
            <Text style={styles.heading}>Pair this client</Text>
            <Text style={styles.text}>
              Enter the code from the Mobile client page of your local ZaafHUB dashboard.
            </Text>
            <Text style={styles.label}>API address</Text>
            <TextInput
              accessibilityLabel="API address"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              value={address}
              onChangeText={setAddress}
              style={styles.input}
            />
            <Text style={styles.label}>Pairing code</Text>
            <TextInput
              accessibilityLabel="Pairing code"
              autoCapitalize="characters"
              autoCorrect={false}
              value={code}
              onChangeText={setCode}
              style={styles.input}
              maxLength={12}
            />
            <Button title="Pair client" disabled={busy || code.length !== 12} onPress={() => action(pair)} />
          </>
        ) : task ? (
          <>
            <Pressable
              onPress={() => {
                setTask(undefined);
                setChoice(undefined);
                setResult(undefined);
                setError('');
              }}
              accessibilityRole="button"
            >
              <Text style={styles.link}>← Mobile cases</Text>
            </Pressable>
            <Text style={styles.label}>
              {catalog?.tasks.find((item) => item.id === task.id)?.reference || 'Activity record'} ·{' '}
              {task.points} XP
            </Text>
            <Text style={styles.heading}>
              {catalog?.tasks.find((item) => item.id === task.id)?.title ?? task.asset}
            </Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Observed evidence</Text>
              <Text style={styles.text}>{task.evidence}</Text>
            </View>
            <Text style={styles.cardTitle}>Choose the control that addresses the finding</Text>
            {task.choices.map((item, index) => (
              <Pressable
                key={index}
                accessibilityRole="radio"
                accessibilityState={{ checked: choice === index }}
                style={[styles.card, choice === index && styles.selected]}
                disabled={busy}
                onPress={() => {
                  setChoice(index);
                  setResult(undefined);
                }}
              >
                <Text style={styles.option}>{item}</Text>
              </Pressable>
            ))}
            <Button
              title="Check control"
              disabled={busy || choice === undefined}
              onPress={() => action(submit)}
            />
            {result && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {result.correct ? 'Control verified' : 'Recheck the evidence'}
                </Text>
                <Text style={styles.text}>
                  {result.verification ?? 'That control leaves the security boundary exposed.'}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={styles.heading}>Mobile cases</Text>
            <Text style={styles.text}>
              {done.size} of 60 cases completed across the workspace ·{' '}
              {catalog?.findings.reduce((sum, item) => sum + item.points, 0) ?? 0} XP
            </Text>
            <View style={styles.actions}>
              <Button title="Refresh" disabled={busy} onPress={() => action(() => refresh(connection))} />
              <Button title="Disconnect" disabled={busy} onPress={() => action(disconnect)} />
            </View>
            {catalog?.tasks.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                style={styles.card}
                onPress={() => setTask(item)}
              >
                <Text style={styles.label}>
                  {done.has(item.id) ? item.reference : item.id.toUpperCase()} · {item.difficulty}
                </Text>
                <Text style={styles.cardTitle}>
                  {done.has(item.id) ? '✓ ' : ''}
                  {done.has(item.id) ? item.title : item.asset}
                </Text>
              </Pressable>
            ))}
          </>
        )}
        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#101820' },
  container: { padding: 22, gap: 12, paddingBottom: 45 },
  brand: { color: '#a9e5bd', fontSize: 23, fontWeight: '700', marginBottom: 12 },
  heading: { fontSize: 29, fontWeight: '700', color: '#e5ebee' },
  text: { color: '#aabac7', fontSize: 14, lineHeight: 22 },
  label: { color: '#adcfbc', fontSize: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#3b4d59',
    color: '#e5ebee',
    backgroundColor: '#15202b',
    padding: 12,
    borderRadius: 8,
  },
  link: { color: '#a9e5bd', paddingBottom: 10 },
  card: {
    backgroundColor: '#15202b',
    borderColor: '#2c3944',
    borderWidth: 1,
    padding: 13,
    borderRadius: 9,
    gap: 6,
  },
  selected: { borderColor: '#a9e5bd', backgroundColor: '#20332c' },
  cardTitle: { color: '#e5ebee', fontWeight: '700', fontSize: 16 },
  option: { color: '#e5ebee', fontSize: 14 },
  button: { backgroundColor: '#a9e5bd', borderRadius: 8, padding: 11, alignItems: 'center' },
  buttonText: { color: '#142820', fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  actions: { flexDirection: 'row', gap: 9 },
  error: { color: '#f7b6ad', paddingBlock: 8 },
});
