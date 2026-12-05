import React from 'react';
import { asMinor, money } from '../format.js';

export default function Summary({ bills }) {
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
