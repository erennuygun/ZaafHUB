import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { post } from '../../api';
import { Breadcrumbs } from '../../shop-ui';
import { useStore } from '../../store';

export function Login() {
  const { signIn, notify } = useStore();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const result = await post<{ user: { id: number; username: string; role: string } }>('/api/auth/login', {
        username,
        password,
      });
      signIn(result.user);
      navigate('/account');
    } catch (reason) {
      notify((reason as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-wrap narrow">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Sign in' }]} />
      <div className="auth-card">
        <LockKeyhole size={22} />
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Sign in</h1>
        <p className="muted">Access your orders, addresses and research desk.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label>
            Username
            <input
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="button primary wide" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          New to Northstar? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </div>
  );
}

export function Register() {
  const { signIn, notify } = useStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const result = await post<{ user: { id: number; username: string; role: string } }>(
        '/api/auth/register',
        form,
      );
      signIn(result.user);
      navigate('/account');
    } catch (reason) {
      notify((reason as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-wrap narrow">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Create account' }]} />
      <div className="auth-card">
        <p className="eyebrow">JOIN NORTHSTAR</p>
        <h1>Create an account</h1>
        <p className="muted">Save addresses, track orders and join the research programme.</p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label>
            Username
            <input
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              required
            />
          </label>
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          <button className="button primary wide" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'} <ArrowRight size={15} />
          </button>
        </form>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
