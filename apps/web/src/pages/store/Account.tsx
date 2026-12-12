import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, LogOut, MapPin, Package, UserRound } from 'lucide-react';
import { api, post, type Progress } from '../../api';
import { Breadcrumbs } from '../../shop-ui';
import { useStore } from '../../store';

interface Address {
  id: string;
  name: string;
  street: string;
  city: string;
  postal: string;
}

const DEFAULT_ADDRESSES: Address[] = [
  { id: 'home', name: 'Demo Shopper', street: '24 Demo Avenue', city: 'Northstar', postal: '00000' },
];

export function Account() {
  const { session, signOut, notify } = useStore();
  const [addresses, setAddresses] = useState<Address[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('northstar.addresses') ?? '') as Address[];
    } catch {
      return DEFAULT_ADDRESSES;
    }
  });
  const [progress, setProgress] = useState<Progress>();
  const [draft, setDraft] = useState({ name: '', street: '', city: '', postal: '' });

  useEffect(() => {
    localStorage.setItem('northstar.addresses', JSON.stringify(addresses));
  }, [addresses]);
  useEffect(() => {
    void api<Progress>('/api/lab/progress')
      .then(setProgress)
      .catch(() => undefined);
  }, []);

  async function saveProfile() {
    if (!session) return;
    try {
      await post('/api/profile', { id: session.id, username: session.username });
      notify('Profile saved.');
    } catch (reason) {
      notify((reason as Error).message, 'error');
    }
  }

  if (!session) {
    return (
      <div className="page-wrap">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Account' }]} />
        <div className="empty-inline tall">
          <UserRound size={30} />
          <h1>Your Northstar account</h1>
          <p>Sign in to see orders, saved addresses and your research progress.</p>
          <div className="confirmation-actions">
            <Link className="button primary" to="/login">
              Sign in
            </Link>
            <Link className="button secondary" to="/register">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Account' }]} />
      <header className="catalog-head">
        <div>
          <p className="eyebrow">ACCOUNT</p>
          <h1>Hello, {session.username}.</h1>
          <p>Manage your details, addresses and Northstar Research progress.</p>
        </div>
        <button className="button secondary small" onClick={signOut}>
          <LogOut size={14} /> Sign out
        </button>
      </header>

      <div className="account-layout">
        <section className="form-card">
          <div className="card-title">
            <UserRound size={17} />
            <h2>Profile</h2>
          </div>
          <label>
            Display name
            <input defaultValue={session.username} onBlur={saveProfile} />
          </label>
          <label>
            Email
            <input defaultValue={`${session.username}@example.com`} />
          </label>
          <label>
            Account type
            <input value={session.role === 'admin' ? 'Administrator' : 'Customer'} readOnly />
          </label>
          <button className="button secondary small" onClick={() => void saveProfile()}>
            Save changes
          </button>
        </section>

        <section className="form-card">
          <div className="card-title">
            <MapPin size={17} />
            <h2>Saved addresses</h2>
          </div>
          {addresses.map((address) => (
            <address key={address.id}>
              <strong>{address.name}</strong>
              <span>
                {address.street}, {address.city} {address.postal}
              </span>
            </address>
          ))}
          <div className="form-grid">
            {(
              [
                ['name', 'Full name'],
                ['street', 'Street'],
                ['city', 'City'],
                ['postal', 'Postal code'],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  value={draft[key]}
                  onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                />
              </label>
            ))}
          </div>
          <button
            className="button secondary small"
            onClick={() => {
              if (Object.values(draft).some((value) => !value.trim())) {
                notify('Complete every address field.', 'error');
                return;
              }
              setAddresses([...addresses, { id: String(Date.now()), ...draft }]);
              setDraft({ name: '', street: '', city: '', postal: '' });
              notify('Address saved.');
            }}
          >
            Add address
          </button>
        </section>

        <section className="form-card account-shortcuts">
          <div className="card-title">
            <Package size={17} />
            <h2>Orders</h2>
          </div>
          <p className="muted">Track a delivery or start a return.</p>
          <Link className="button secondary small" to="/orders">
            View order history <ArrowRight size={13} />
          </Link>
        </section>

        <section className="form-card research-card">
          <div className="card-title">
            <FlaskConical size={17} />
            <h2>Northstar Research</h2>
          </div>
          <p className="muted">
            Our security research programme. Submit findings, collect points and climb the leaderboard.
          </p>
          {progress && (
            <div className="mini-progress">
              <div>
                <strong>{progress.solvedCount}</strong>
                <small>of {progress.total} findings</small>
              </div>
              <div>
                <strong>{progress.points}</strong>
                <small>points</small>
              </div>
            </div>
          )}
          <Link className="button primary small" to="/lab">
            Open research desk <ArrowRight size={13} />
          </Link>
        </section>
      </div>
    </div>
  );
}
