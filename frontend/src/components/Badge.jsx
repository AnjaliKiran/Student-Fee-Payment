import React from 'react';

const statusLabels = { DUE: 'Due', PARTIAL: 'Part paid', OVERDUE: 'Overdue', PAID: 'Paid' };

export default function Badge({ status }) {
  return <span className={`badge ${status.toLowerCase()}`}>{statusLabels[status]}</span>;
}
