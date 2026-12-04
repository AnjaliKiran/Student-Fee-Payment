import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const asMinor = value => Math.round(value * 100);
const money = value => rupees.format(value / 100);
const campusDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
});
const date = value => campusDate.format(new Date(value));
const billRef = id => `INV-${String(id).padStart(4, '0')}`;
const statusLabels = { DUE: 'Due', PARTIAL: 'Part paid', OVERDUE: 'Overdue', PAID: 'Paid' };

async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error('Could not reach the portal. Check your connection and try again.');
  }
  if (response.status === 204) return null;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(result?.detail || result?.message || 'The request could not be completed.');
    error.status = response.status;
    throw error;
  }
  return result;
}

function post(path, session, body) {
  const headers = { [session.csrfHeader]: session.csrfToken };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return api(path, { method: 'POST', headers, body: JSON.stringify(body) });
}

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true">A</span>
    <span><strong>Academic ERP</strong><small>Fee Portal</small></span></div>;
}

function Banner({ children, good = false }) {
  return <p role={good ? 'status' : 'alert'} className={good ? 'banner success' : 'banner'}>{children}</p>;
}

function Login({ session, error, onLogin, onRetry }) {
  const failure = new URLSearchParams(location.search).get('login');
  const oauthMessages = {
    denied: 'This Google account is not registered for the portal.',
    failed: 'Google sign-in was cancelled or could not be completed. Please try again.',
    unavailable: 'Google sign-in is not configured.',
  };
  return <div className="login-layout">
    <section className="login-cover">
      <Brand />
      <div className="login-intro"><p className="eyebrow">Student fee payment</p>
        <h1>Manage your academic fees.</h1>
        <p>View your bills, pay in instalments and keep track of every payment.</p>
      </div>
      <p className="cover-footer">Academic ERP · Finance Office</p>
    </section>
    <main className="login-main">
      <div className="login-card">
        <p className="eyebrow">Account access</p><h2>Sign in</h2>
        <p className="muted">Use your registered Google account to access the fee portal.</p>
        {failure && oauthMessages[failure] && <Banner>{oauthMessages[failure]}</Banner>}
        {error && <Banner>{error}</Banner>}
        {!session && <button className="button secondary" type="button" onClick={onRetry}>Retry connection</button>}
        {session?.googleEnabled && <a className="button primary google" href="/api/auth/google">Continue with Google</a>}
        {session && !session.googleEnabled && <p className="notice">Google sign-in is not configured.</p>}
        {session?.demoEnabled && <div className="demo">
          <p className="eyebrow">Local demo accounts</p>
          <button className="button secondary" onClick={() => onLogin('student@example.test')}>Student · Aanya Rao</button>
          <button className="button secondary" onClick={() => onLogin('student2@example.test')}>Student · Rohan Shah</button>
          <button className="button secondary" onClick={() => onLogin('admin@example.test')}>Finance administrator</button>
        </div>}
      </div>
    </main>
  </div>;
}

function Summary({ bills }) {
  const totals = bills.reduce((total, bill) => ({
    billed: total.billed + asMinor(bill.amount), paid: total.paid + asMinor(bill.paid),
    outstanding: total.outstanding + asMinor(bill.remaining),
  }), { billed: 0, paid: 0, outstanding: 0 });
  const outstanding = bills.filter(bill => bill.remaining > 0).length;
  const metrics = [
    ['Outstanding balance', totals.outstanding, `${outstanding} open ${outstanding === 1 ? 'bill' : 'bills'}`],
    ['Total paid', totals.paid, 'Across all instalments'],
    ['Total billed', totals.billed, `${bills.length} assigned ${bills.length === 1 ? 'bill' : 'bills'}`],
  ];
  return <section aria-label="Fee summary" className="summary">
    {metrics.map(([label, amount, note], index) => <article className={index === 0 ? 'metric featured' : 'metric'} key={label}>
      <p>{label}</p><strong>{money(amount)}</strong><small>{note}</small>
    </article>)}
  </section>;
}

function Badge({ status }) {
  return <span className={`badge ${status.toLowerCase()}`}>{statusLabels[status]}</span>;
}

function Bills({ bills, admin, filter, setFilter, onSelect }) {
  const visible = bills.filter(bill => filter === 'all' || (filter === 'open' ? bill.remaining > 0 : bill.status === 'PAID'));
  return <section className="panel" aria-label={admin ? 'Student bills' : 'Your bills'}>
    <header className="panel-header">
      <div><h2>{admin ? 'Student bills' : 'Your bills'}</h2><p className="muted">
        {admin ? 'Review assigned bills and their instalments.' : 'View balances and pay in instalments.'}</p></div>
      <div className="filters" aria-label="Filter bills">
        {[['all', 'All bills'], ['open', 'Open'], ['paid', 'Paid']].map(([value, name]) =>
          <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{name}</button>)}
      </div>
    </header>
    {visible.length === 0 ? <p className="empty">There are no bills in this view.</p>
      : <div className="table-scroll"><table>
        <thead><tr>{admin && <th scope="col">Student</th>}<th scope="col">Bill</th><th scope="col">Due date</th>
          <th scope="col">Billed</th><th scope="col">Paid</th><th scope="col">Balance</th>
          <th scope="col">Status</th><th scope="col">Action</th></tr></thead>
        <tbody>{visible.map(bill => <tr key={`${bill.studentId}-${bill.id}`}>
          {admin && <td><strong>{bill.studentName}</strong><small>{bill.rollNumber}</small></td>}
          <td><strong>{bill.description}</strong><small>{billRef(bill.id)}</small></td>
          <td>{date(bill.deadline)}</td><td>{money(asMinor(bill.amount))}</td><td>{money(asMinor(bill.paid))}</td>
          <td><strong>{money(asMinor(bill.remaining))}</strong></td><td><Badge status={bill.status} /></td>
          <td><button className={admin || bill.status === 'PAID' ? 'button secondary compact' : 'button primary compact'}
            onClick={() => onSelect(bill)}>{admin || bill.status === 'PAID' ? 'Details' : 'Pay bill'}</button></td>
        </tr>)}</tbody>
      </table></div>}
  </section>;
}

function Payments({ payments, bills }) {
  if (!payments.length) return <p className="empty">No instalments have been recorded.</p>;
  const labels = new Map(bills.map(bill => [bill.id, bill.description]));
  return <div className="table-scroll"><table>
    <thead><tr><th scope="col">Reference</th><th scope="col">Bill</th><th scope="col">Date</th><th scope="col">Amount</th></tr></thead>
    <tbody>{payments.map(payment => <tr key={payment.id}>
      <td><strong>PAY-{payment.id}</strong><small>{payment.description}</small></td>
      <td>{labels.get(payment.billId) || billRef(payment.billId)}</td>
      <td>{date(payment.paymentDate)}</td><td><strong>{money(asMinor(payment.amount))}</strong></td>
    </tr>)}</tbody>
  </table></div>;
}

function BillDialog({ bill, admin, payments, session, onClose, onPaid, onExpired }) {
  const dialog = useRef(null);
  const request = useRef(null);
  const inFlight = useRef(false);
  const [amount, setAmount] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [entries, setEntries] = useState(admin ? null : payments.filter(payment => payment.billId === bill.id));
  const percent = Math.min(100, Math.round(bill.paid / bill.amount * 100));

  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (!admin) return;
    let active = true;
    api(`/admin/students/${bill.studentId}/bills/${bill.id}/payments`).then(result => {
      if (active) setEntries(result);
    }).catch(failure => {
      if (!active) return;
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    });
    return () => { active = false; };
  }, [admin, bill.id, bill.studentId, onExpired]);

  async function submit(event) {
    event.preventDefault();
    if (inFlight.current) return;
    const value = amount.trim();
    const cents = asMinor(Number(value));
    if (!/^[0-9]{1,10}(\.[0-9]{1,2})?$/.test(value) || cents <= 0 || cents > asMinor(bill.remaining)) {
      setError(`Enter an amount between ₹0.01 and ${money(asMinor(bill.remaining))}.`);
      return;
    }
    if (request.current?.amount !== value) request.current = { amount: value, requestId: crypto.randomUUID() };
    inFlight.current = true;
    setPending(true);
    setError('');
    try {
      const payment = await post(`/student/bills/${bill.id}/payments`, session, request.current);
      onPaid(payment);
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return <dialog ref={dialog} aria-labelledby="bill-title" onCancel={event => {
    event.preventDefault();
    if (!pending) onClose();
  }}>
    <header className="dialog-header">
      <div><p className="eyebrow">{billRef(bill.id)}{admin && ` · ${bill.studentName}`}</p>
        <h2 id="bill-title">{bill.description}</h2></div>
      <button className="button secondary compact" disabled={pending} onClick={onClose}>Close</button>
    </header>
    <div className="dialog-body">
      <div className="bill-meta"><Badge status={bill.status} /><span>Due {date(bill.deadline)}</span></div>
      <div className="balance-line"><strong>{money(asMinor(bill.remaining))}</strong><span>remaining</span></div>
      <progress max="100" value={percent} aria-label="Bill paid percentage" />
      <p className="muted">{money(asMinor(bill.paid))} paid of {money(asMinor(bill.amount))}</p>
      {error && <Banner>{error}</Banner>}
      {!admin && bill.remaining > 0 && <form className="payment-form" onSubmit={submit}>
        <label htmlFor="amount">Instalment amount (INR)</label>
        <div className="amount-row">
          <input id="amount" inputMode="decimal" value={amount} placeholder="0.00" disabled={pending}
            required onChange={event => setAmount(event.target.value)} />
          <button type="button" disabled={pending} className="button secondary"
            onClick={() => setAmount((asMinor(bill.remaining) / 100).toFixed(2))}>Full balance</button>
        </div>
        <p className="notice">Simulated payment. No money will be transferred.</p>
        <button className="button primary" disabled={pending}>{pending ? 'Recording…' : 'Record payment'}</button>
      </form>}
      <h3>Instalments</h3>
      {entries !== null ? <Payments payments={entries} bills={[bill]} />
        : !error && <p role="status">Loading instalments…</p>}
    </div>
  </dialog>;
}

function Portal({ session, onLogout, onExpired }) {
  const { account } = session;
  const admin = account.role === 'ADMIN';
  const [data, setData] = useState(null);
  const [page, setPage] = useState('bills');
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [reload, setReload] = useState(0);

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

function App() {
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

  async function login(email) {
    if (authBusy) return;
    setAuthBusy(true);
    setError('');
    try {
      await post('/auth/demo', session, { email });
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
  if (!session?.account) return <Login session={session} error={error} onLogin={login} onRetry={() => {
    setError(''); refresh();
  }} />;
  return <>{error && <Banner>{error}</Banner>}<Portal session={session} onLogout={logout} onExpired={expired} /></>;
}

createRoot(document.getElementById('root')).render(<App />);
