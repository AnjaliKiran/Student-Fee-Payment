import React, { useEffect, useRef, useState } from 'react';
import { api, post } from '../api.js';
import { asMinor, billRef, date, money } from '../format.js';
import Badge from './Badge.jsx';
import Banner from './Banner.jsx';
import Payments from './Payments.jsx';

export default function BillDialog({ bill, admin, payments, session, onClose, onPaid, onExpired }) {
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
