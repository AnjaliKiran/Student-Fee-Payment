import React, { useEffect, useState } from 'react';
import { api, post } from '../api.js';
import { asMinor, money } from '../format.js';
import Banner from './Banner.jsx';
import BillDialog from './BillDialog.jsx';
import Bills from './Bills.jsx';
import Brand from './Brand.jsx';
import Payments from './Payments.jsx';
import Summary from './Summary.jsx';

export default function Portal({ session, onLogout, onExpired, onPasswordSet }) {
  const { account } = session;
  const admin = account.role === 'ADMIN';
  const [data, setData] = useState(null);
  const [page, setPage] = useState('bills');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [reload, setReload] = useState(0);
  const [passwordError, setPasswordError] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);

  async function setPassword(event) {
    event.preventDefault();
    if (passwordBusy) return;
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    if (password !== fields.get('confirmation')) {
      setPasswordError('The passwords do not match.');
      return;
    }
    setPasswordBusy(true);
    setPasswordError('');
    try {
      await post('/auth/password', session, { password });
      setReceipt('Portal password set. You can now sign in with your email and password.');
      onPasswordSet();
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setPasswordError(failure.message);
    } finally {
      setPasswordBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    api(admin ? '/admin/bills' : '/student/dashboard').then(result => {
      if (active) {
        setData(admin ? { bills: result, payments: [] } : result);
        setError('');
      }
    }).catch(failure => {
      if (!active) return;
      if (failure.status === 401) onExpired();
      else {
        setData(null);
        setError(failure.message);
      }
    });
    return () => { active = false; };
  }, [admin, onExpired, reload]);

  function paid(payment) {
    setSelected(null);
    setData(null);
    setReceipt(`Payment of ${money(asMinor(payment.amount))} recorded. Reference PAY-${payment.id}.`);
    setReload(value => value + 1);
  }

  return <div className="portal">
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Fee portal">
        <button aria-current={page === 'bills' ? 'page' : undefined} onClick={() => setPage('bills')}>{admin ? 'Billing ledger' : 'Bills overview'}</button>
        {!admin && <button aria-current={page === 'history' ? 'page' : undefined} onClick={() => setPage('history')}>Payment history</button>}
      </nav>
      <div className="side-footer"><span>Academic ERP</span><small>Finance Office</small></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <span>{admin ? 'Admin workspace' : 'Student workspace'}</span>
        <div className="account"><span className="avatar" aria-hidden="true">{account.name.slice(0, 1)}</span>
          <div><strong>{account.name}</strong><small>{admin ? 'Admin' : 'Normal user'}</small></div>
          <button className="button secondary compact" onClick={onLogout}>Sign out</button>
        </div>
      </header>
      <main className="content">
        <div className="page-heading"><p className="eyebrow">{admin ? 'Finance Office' : 'Student finance'}</p>
          <h1>{admin ? 'Billing ledger' : page === 'history' ? 'Payment history' : 'Student fees'}</h1>
          <p className="muted">{admin ? 'Review student balances and recorded payments.'
            : page === 'history' ? 'Every recorded instalment, in one place.' : `Welcome, ${account.name.split(' ')[0]}. Here is your fee overview.`}</p>
        </div>
        {session.canSetPassword && <details className="panel password-panel">
          <summary>Set a portal password</summary>
          <form className="password-form" onSubmit={setPassword}>
            <small>Use 12 or more characters, up to 72 bytes.</small>
            <label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
            <label>Confirm password<input name="confirmation" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
            {passwordError && <Banner>{passwordError}</Banner>}
            <button className="button primary" disabled={passwordBusy}>Save password</button>
          </form>
        </details>}
        {receipt && <Banner good>{receipt}</Banner>}
        {error && <><Banner>{error}</Banner><button className="button secondary" onClick={() => {
          setError(''); setReload(value => value + 1);
        }}>Retry</button></>}
        {!data && !error && <p role="status">Loading fee records…</p>}
        {data && page === 'bills' && <>
          <Summary bills={data.bills} />
          <Bills bills={data.bills} admin={admin} filter={filter} setFilter={setFilter}
            onSelect={bill => { setReceipt(''); setSelected(bill); }} />
        </>}
        {data && page === 'history' && <section className="panel" aria-label="Recorded instalments">
          <header className="panel-header"><h2>Recorded instalments</h2></header>
          <Payments payments={data.payments} bills={data.bills} />
        </section>}
      </main>
    </div>
    {selected && <BillDialog bill={selected} admin={admin} payments={data.payments} session={session}
      onClose={() => setSelected(null)} onPaid={paid} onExpired={onExpired} />}
  </div>;
}
