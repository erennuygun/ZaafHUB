import { useEffect, useState } from 'react';
import {
  Linking,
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

const STORAGE_KEY = 'zaafhub.training.device';
type Connection = { url: string; token: string };
type Progress = { solvedCount: number; total: number; points: number; percent: number };

const LABS: { title: string; path: string; note: string }[] = [
  { title: 'Hardcoded secret', path: '/api/lab/mobile/config', note: 'API keys ship in the app config' },
  { title: 'Insecure storage', path: '/api/lab/mobile/storage', note: 'Token in SharedPreferences' },
  { title: 'Debug logs', path: '/api/lab/mobile/logs', note: 'Verbose OkHttp logging' },
  { title: 'Exported activity', path: '/api/lab/mobile/exported', note: 'DebugActivity is public' },
  { title: 'Backup', path: '/api/lab/mobile/backup', note: 'adb backup leaks the session' },
  { title: 'BOLA invoice', path: '/api/lab/mobile/invoices/1003', note: 'Any invoice id is accepted' },
];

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
      ...(token ? { 'x-player': 'mobile-demo' } : {}),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error((result as { message?: string }).message ?? 'The request failed.');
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
  const [progress, setProgress] = useState<Progress>();
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  function action(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    void work()
      .catch((reason) => setError((reason as Error).message))
      .finally(() => setBusy(false));
  }

  async function refresh(current: Connection) {
    const next = await request<Progress>(current.url, '/api/lab/progress', current.token);
    setProgress(next);
  }

  useEffect(() => {
    action(async () => {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved) {
        const { url, token } = JSON.parse(saved) as Connection;
        const current = { url: localUrl(url), token };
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

  function lab(path: string) {
    if (!connection) return;
    action(async () => {
      const result = await request<unknown>(connection.url, path, connection.token);
      setOutput(JSON.stringify(result, null, 2));
    });
  }

  async function disconnect() {
    await SecureStore.deleteItemAsync(STORAGE_KEY);
    setConnection(undefined);
    setProgress(undefined);
    setOutput('');
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.brand}>ZaafHUB</Text>
          <Text style={styles.tagline}>vulnerable by design · mobile lab</Text>
        </View>
        {!connection ? (
          <>
            <Text style={styles.heading}>Pair this client</Text>
            <Text style={styles.text}>Generate a code in the web dashboard under Mobile.</Text>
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
              value={code}
              onChangeText={setCode}
              style={styles.input}
              maxLength={12}
            />
            <Button title="Pair client" disabled={busy || code.length !== 12} onPress={() => action(pair)} />
          </>
        ) : (
          <>
            {progress && (
              <View style={styles.scoreCard}>
                <Text style={styles.scoreValue}>{progress.percent}%</Text>
                <Text style={styles.text}>
                  {progress.solvedCount}/{progress.total} challenges · {progress.points} points
                </Text>
              </View>
            )}
            <Text style={styles.heading}>Mobile attack surface</Text>
            {LABS.map((entry) => (
              <Pressable key={entry.path} style={styles.lab} onPress={() => lab(entry.path)}>
                <Text style={styles.labTitle}>{entry.title}</Text>
                <Text style={styles.labNote}>{entry.note}</Text>
                <Text style={styles.labPath}>{entry.path}</Text>
              </Pressable>
            ))}
            <Button title="Open web storefront" onPress={() => void Linking.openURL(connection.url)} />
            <Button title="Refresh progress" onPress={() => action(() => refresh(connection))} />
            <Button title="Disconnect" onPress={() => void disconnect()} />
          </>
        )}
        {output ? <Text style={styles.output}>{output}</Text> : null}
        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0e1d15' },
  container: { padding: 22, gap: 11, paddingBottom: 48 },
  header: { marginBottom: 8 },
  brand: { color: '#a9e5bd', fontSize: 27, fontWeight: '800' },
  tagline: { color: '#7fa58d', fontSize: 11, letterSpacing: 1 },
  heading: { fontSize: 22, fontWeight: '700', color: '#e8f3ec', marginTop: 6 },
  text: { color: '#a8bfb0', fontSize: 13, lineHeight: 20 },
  label: { color: '#a9cdb6', fontSize: 11, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#36513f',
    color: '#e8f3ec',
    backgroundColor: '#16281d',
    padding: 12,
    borderRadius: 8,
  },
  button: { backgroundColor: '#a9e5bd', borderRadius: 8, padding: 11, alignItems: 'center', marginTop: 3 },
  buttonText: { color: '#142820', fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  scoreCard: {
    backgroundColor: '#173322',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2b5038',
  },
  scoreValue: { color: '#a9e5bd', fontSize: 30, fontWeight: '800' },
  lab: {
    backgroundColor: '#16281d',
    borderRadius: 9,
    padding: 11,
    borderWidth: 1,
    borderColor: '#2c4636',
    gap: 2,
  },
  labTitle: { color: '#e8f3ec', fontSize: 13, fontWeight: '700' },
  labNote: { color: '#8fa99a', fontSize: 11 },
  labPath: { color: '#5f7a69', fontSize: 9 },
  output: { backgroundColor: '#08120c', color: '#bfe8cc', fontSize: 10, padding: 10, borderRadius: 8 },
  error: { color: '#f7b6ad', paddingVertical: 8 },
});
