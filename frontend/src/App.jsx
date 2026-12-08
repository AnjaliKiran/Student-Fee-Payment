import React, { useEffect, useState } from 'react';
import { api, post } from './api.js';
import Banner from './components/Banner.jsx';
import Login from './components/Login.jsx';
import Portal from './components/Portal.jsx';

export default function App() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);

  const expired = React.useCallback(() => {
    setSession(previous => previous ? { ...previous, account: null } : null);
    setError('Your session expired. Sign in again to continue.');
    api('/auth/session').then(setSession).catch(() => {});
  }, []);

  async function refresh() {
    setLoading(true);
    try { setSession(await api('/auth/session')); }
    catch (failure) { setError(failure.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { refresh(); }, []);

  async function login(path, credentials) {
    if (authBusy) return;
    setAuthBusy(true);
    setError('');
    try {
      await post(path, session, credentials);
      history.replaceState(null, '', '/');
      await refresh();
    } catch (failure) { setError(failure.message); }
    finally { setAuthBusy(false); }
  }

  async function logout() {
    if (authBusy) return;
    setAuthBusy(true);
    setError('');
    try {
      await post('/auth/logout', session);
      setSession(null);
      await refresh();
    } catch (failure) {
      if (failure.status === 401 || failure.status === 403) expired();
      else setError(failure.message);
    } finally { setAuthBusy(false); }
  }

  if (loading) return <main className="loading" role="status">Loading Academic ERP…</main>;
  if (!session?.account) return <Login session={session} error={error} busy={authBusy}
    onLogin={(email, password) => login('/auth/password/login', { email, password })}
    onDemo={email => login('/auth/demo', { email })} onRetry={() => {
    setError(''); refresh();
  }} />;
  return <>{error && <Banner>{error}</Banner>}<Portal session={session} onLogout={logout} onExpired={expired}
    onPasswordSet={() => setSession(previous => ({ ...previous, canSetPassword: false }))} /></>;
}
