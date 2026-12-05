import React from 'react';
import { asMinor, billRef, date, money } from '../format.js';
import Badge from './Badge.jsx';

export default function Bills({ bills, admin, filter, setFilter, onSelect }) {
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
