import React from 'react';
import { asMinor, billRef, date, money } from '../format.js';

export default function Payments({ payments, bills }) {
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
